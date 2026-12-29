#!/usr/bin/env bash
set -Eeuo pipefail

# ==============================================================================
# Marijuana Packaging Master - Zero-Downtime Linux VPS Auto-Deploy Script
# Triggered asynchronously by POST /api/deploy-webhook on main/master pushes.
# Safeguards persistent data/, public/uploads/, and storage/ across git resets.
# ==============================================================================

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
REPO_DIR="$(cd "${SCRIPT_DIR}/.." && pwd)"
LOG_FILE="${REPO_DIR}/deploy/deploy.log"
BACKUP_ROOT="${REPO_DIR}/deploy/backups"
LOCK_FILE="${REPO_DIR}/deploy/.deploy.lock"
BRANCH="${1:-${DEPLOY_BRANCH:-main}}"
PM2_TARGET="${PM2_APP_NAME:-all}"
SYSTEMD_SERVICE="${SYSTEMD_SERVICE:-mpm-portal.service}"
BACKUP_UPLOADS="${BACKUP_UPLOADS:-0}"
START_EPOCH="$(date +%s)"

mkdir -p "${REPO_DIR}/deploy" "${BACKUP_ROOT}" "${REPO_DIR}/data" "${REPO_DIR}/public/uploads" "${REPO_DIR}/storage"
touch "${LOG_FILE}"

log() {
  local ts
  ts="$(date '+%Y-%m-%d %H:%M:%S')"
  echo "[${ts}] $*" | tee -a "${LOG_FILE}"
}

on_error() {
  local exit_code=$?
  local line_no="${1:-unknown}"
  log "ERROR: Auto-deploy aborted at line ${line_no} (exit=${exit_code})."
  exit "${exit_code}"
}
trap 'on_error ${LINENO}' ERR

# Prevent concurrent overlapping deploys if multiple pushes arrive rapidly
exec 200>"${LOCK_FILE}"
log "Waiting for deploy lock (${LOCK_FILE})..."
flock -w 120 200 || {
  log "ERROR: Timed out waiting for concurrent deploy lock."
  exit 1
}

cd "${REPO_DIR}"
log "=================================================================="
log "Starting auto-deploy | repo=${REPO_DIR} | branch=${BRANCH} | commit=${DEPLOY_COMMIT:-head}"

# ------------------------------------------------------------------------------
# Step 1: Pre-sync snapshot backup of storage/, data/, and public/uploads/
# ------------------------------------------------------------------------------
TIMESTAMP="$(date '+%Y%m%d-%H%M%S')"
BACKUP_DIR="${BACKUP_ROOT}/backup-${TIMESTAMP}"
mkdir -p "${BACKUP_DIR}"

if [ -d "${REPO_DIR}/storage" ] && [ "$(ls -A "${REPO_DIR}/storage" 2>/dev/null || true)" ]; then
  cp -a "${REPO_DIR}/storage" "${BACKUP_DIR}/storage"
  log "Backed up storage/ -> ${BACKUP_DIR}/storage"
else
  log "Skipping storage/ backup (empty or missing)."
fi

if [ -d "${REPO_DIR}/data" ] && [ "$(ls -A "${REPO_DIR}/data" 2>/dev/null || true)" ]; then
  cp -a "${REPO_DIR}/data" "${BACKUP_DIR}/data"
  log "Backed up data/ -> ${BACKUP_DIR}/data"
fi

if [ "${BACKUP_UPLOADS}" = "1" ] && [ -d "${REPO_DIR}/public/uploads" ] && [ "$(ls -A "${REPO_DIR}/public/uploads" 2>/dev/null || true)" ]; then
  cp -a "${REPO_DIR}/public/uploads" "${BACKUP_DIR}/uploads"
  log "Backed up public/uploads/ -> ${BACKUP_DIR}/uploads"
else
  log "Skipping public/uploads/ snapshot (preserved untouched via .gitignore; set BACKUP_UPLOADS=1 to snapshot)."
fi

# Keep only the latest 10 backup snapshots
if ls -1dt "${BACKUP_ROOT}"/backup-* >/dev/null 2>&1; then
  ls -1dt "${BACKUP_ROOT}"/backup-* | tail -n +11 | xargs -r rm -rf --
fi

# ------------------------------------------------------------------------------
# Step 2: Sync Git code strictly without touching .gitignore'd media/DB dirs
# ------------------------------------------------------------------------------
log "Fetching remote branches from origin..."
git fetch --all --prune >>"${LOG_FILE}" 2>&1

TARGET_REF="origin/${BRANCH}"
if ! git rev-parse --verify "${TARGET_REF}" >/dev/null 2>&1; then
  if [ "${BRANCH}" = "main" ] && git rev-parse --verify "origin/master" >/dev/null 2>&1; then
    TARGET_REF="origin/master"
    log "Notice: origin/main not found, falling back to origin/master."
  else
    log "ERROR: Remote ref ${TARGET_REF} does not exist."
    exit 1
  fi
fi

log "Resetting tracked source tree to ${TARGET_REF} (ignored storage/data/uploads preserved)..."
git reset --hard "${TARGET_REF}" >>"${LOG_FILE}" 2>&1

# Ensure deploy script keeps executable permission after git reset
chmod +x "${REPO_DIR}/deploy/auto-deploy.sh"

# ------------------------------------------------------------------------------
# Step 3: Deterministic dependency install & production Vite build
# ------------------------------------------------------------------------------
log "Installing production dependencies via npm ci..."
npm ci --no-audit --no-fund >>"${LOG_FILE}" 2>&1

log "Building frontend & TypeScript bundle via npm run build..."
npm run build >>"${LOG_FILE}" 2>&1

# Guarantee persistent runtime directories still exist after build
mkdir -p "${REPO_DIR}/data" "${REPO_DIR}/public/uploads" "${REPO_DIR}/storage"

# ------------------------------------------------------------------------------
# Step 4: Restart systemd service (preferred) or reload PM2 fallback
# ------------------------------------------------------------------------------
if command -v systemctl >/dev/null 2>&1 && (systemctl is-active --quiet "${SYSTEMD_SERVICE}" || systemctl list-unit-files "${SYSTEMD_SERVICE}" 2>/dev/null | grep -q "${SYSTEMD_SERVICE}"); then
  log "Restarting systemd service (${SYSTEMD_SERVICE})..."
  if [ "$(id -u)" -eq 0 ]; then
    systemctl restart "${SYSTEMD_SERVICE}" >>"${LOG_FILE}" 2>&1
  elif sudo -n systemctl restart "${SYSTEMD_SERVICE}" >>"${LOG_FILE}" 2>&1; then
    true
  else
    log "WARNING: Could not restart ${SYSTEMD_SERVICE} without password. Configure /etc/sudoers.d/mpm-portal-deploy or run webhook service as root."
    exit 1
  fi
  if systemctl is-active --quiet "${SYSTEMD_SERVICE}"; then
    log "systemd service ${SYSTEMD_SERVICE} is active."
  else
    log "ERROR: systemd service ${SYSTEMD_SERVICE} failed to become active."
    exit 1
  fi
elif command -v pm2 >/dev/null 2>&1; then
  if [ -n "$(pm2 pid all 2>/dev/null || true)" ]; then
    log "Reloading PM2 processes (${PM2_TARGET})..."
    pm2 reload "${PM2_TARGET}" --update-env >>"${LOG_FILE}" 2>&1
  else
    log "No running PM2 processes found; starting from deploy/ecosystem.config.cjs..."
    pm2 start "${REPO_DIR}/deploy/ecosystem.config.cjs" --update-env >>"${LOG_FILE}" 2>&1
  fi
  pm2 save >>"${LOG_FILE}" 2>&1 || true
else
  log "WARNING: Neither systemd (${SYSTEMD_SERVICE}) nor pm2 found. Build succeeded, skipped service restart."
fi

END_EPOCH="$(date +%s)"
DURATION="$((END_EPOCH - START_EPOCH))"
log "Auto-deploy completed cleanly in ${DURATION}s (target=${TARGET_REF})."
