#!/usr/bin/env bash
set -Eeuo pipefail

# ==============================================================================
# Marijuana Packaging Master - One-Time VPS Git + Auto-Deploy Bootstrap
# Supports safe IN-PLACE conversion of existing /var/www/mpm-portal
# running under systemd (mpm-portal.service on 127.0.0.1:3001) or PM2.
#
# Usage:
#   bash deploy/server-bootstrap.sh [REPO_SSH_URL] [TARGET_DIR] [OLD_SITE_DIR]
# Example (in-place attach for current production site):
#   bash deploy/server-bootstrap.sh git@github.com:cartsdeliverymike/marijuanapackagingmaster.com.git /var/www/mpm-portal
# ==============================================================================

REPO_URL="${1:-git@github.com:cartsdeliverymike/marijuanapackagingmaster.com.git}"
TARGET_DIR="${2:-/var/www/mpm-portal}"
OLD_SITE_DIR="${3:-}"
SYSTEMD_SERVICE="${SYSTEMD_SERVICE:-mpm-portal.service}"
DOMAIN_URL="${DOMAIN_URL:-https://marijuanapackagingmaster.com}"
KEY_PATH="${HOME}/.ssh/mpm_deploy_ed25519"
SSH_CONFIG="${HOME}/.ssh/config"

echo "==> 目标仓库: ${REPO_URL}"
echo "==> 部署目录: ${TARGET_DIR}"
echo "==> 线上域名: ${DOMAIN_URL}"
if [ -n "${OLD_SITE_DIR}" ]; then
  echo "==> 旧站目录: ${OLD_SITE_DIR} (仅迁移 .env / data / public/uploads / storage)"
fi

# ------------------------------------------------------------------------------
# Step 1: Preflight checks
# ------------------------------------------------------------------------------
for cmd in git node npm flock openssl; do
  if ! command -v "${cmd}" >/dev/null 2>&1; then
    echo "[ERROR] 缺少必要命令: ${cmd}。请先安装后再运行本脚本。"
    if [ "${cmd}" = "node" ] || [ "${cmd}" = "npm" ]; then
      echo "建议安装 Node.js 22 LTS:"
      echo "  curl -fsSL https://deb.nodesource.com/setup_22.x | sudo -E bash - && sudo apt-get install -y nodejs"
    fi
    exit 1
  fi
done

NODE_MAJOR="$(node -p "process.versions.node.split('.')[0]")"
if [ "${NODE_MAJOR}" -lt 20 ]; then
  echo "[ERROR] 当前 Node.js 版本过低 ($(node -v))，Vite 7 需要 Node.js >= 20.19。"
  echo "请执行以下命令升级到 Node.js 22 LTS 后重试:"
  echo "  curl -fsSL https://deb.nodesource.com/setup_22.x | sudo -E bash - && sudo apt-get install -y nodejs"
  exit 1
fi

HAS_SYSTEMD_UNIT="0"
if command -v systemctl >/dev/null 2>&1 && (systemctl is-active --quiet "${SYSTEMD_SERVICE}" || systemctl list-unit-files "${SYSTEMD_SERVICE}" 2>/dev/null | grep -q "${SYSTEMD_SERVICE}"); then
  HAS_SYSTEMD_UNIT="1"
  echo "==> 检测到 systemd 服务: ${SYSTEMD_SERVICE}"
else
  if ! command -v pm2 >/dev/null 2>&1; then
    echo "==> 未检测到 systemd (${SYSTEMD_SERVICE}) 或 pm2，正在全局安装 pm2..."
    npm install -g pm2
  fi
fi

# ------------------------------------------------------------------------------
# Step 2: Generate GitHub Deploy Key & configure SSH
# ------------------------------------------------------------------------------
mkdir -p "${HOME}/.ssh"
chmod 700 "${HOME}/.ssh"

if [ ! -f "${KEY_PATH}" ]; then
  echo "==> 生成专用只读 Deploy Key: ${KEY_PATH}"
  ssh-keygen -t ed25519 -N "" -C "mpm-vps-deploy" -f "${KEY_PATH}"
fi

touch "${SSH_CONFIG}"
chmod 600 "${SSH_CONFIG}"
if ! grep -q "IdentityFile ${KEY_PATH}" "${SSH_CONFIG}" 2>/dev/null; then
  {
    echo ""
    echo "Host github.com"
    echo "  HostName github.com"
    echo "  User git"
    echo "  IdentityFile ${KEY_PATH}"
    echo "  IdentitiesOnly yes"
  } >> "${SSH_CONFIG}"
fi

touch "${HOME}/.ssh/known_hosts"
if ! ssh-keygen -F github.com >/dev/null 2>&1; then
  ssh-keyscan -H github.com >> "${HOME}/.ssh/known_hosts" 2>/dev/null || true
fi

echo ""
echo "=================================================================="
echo "请将下面的公钥添加到 GitHub 仓库（只读 Deploy key 即可）："
echo "路径: GitHub 仓库 -> Settings -> Deploy keys -> Add deploy key"
echo "------------------------------------------------------------------"
cat "${KEY_PATH}.pub"
echo "=================================================================="
read -r -p "添加完成后按回车继续..."

echo "==> 测试 GitHub SSH 连通性..."
SSH_TEST_OUTPUT="$(ssh -o StrictHostKeyChecking=accept-new -T git@github.com 2>&1 || true)"
echo "${SSH_TEST_OUTPUT}"
if ! echo "${SSH_TEST_OUTPUT}" | grep -qi "successfully authenticated"; then
  echo "[ERROR] GitHub SSH 认证未通过，请确认公钥已正确添加到 Deploy keys 后重试。"
  exit 1
fi

# ------------------------------------------------------------------------------
# Step 3: Clone fresh OR safely attach Git in-place to existing TARGET_DIR
# ------------------------------------------------------------------------------
if [ -d "${TARGET_DIR}/.git" ]; then
  echo "==> ${TARGET_DIR} 已是 Git 仓库，正在拉取最新 origin/main..."
  git -C "${TARGET_DIR}" remote set-url origin "${REPO_URL}"
  git -C "${TARGET_DIR}" fetch --all --prune
  git -C "${TARGET_DIR}" reset --hard origin/main
elif [ -d "${TARGET_DIR}" ] && [ -n "$(ls -A "${TARGET_DIR}" 2>/dev/null || true)" ]; then
  TS="$(date +%Y%m%d-%H%M%S)"
  PREGIT_BACKUP="${TARGET_DIR}-pregit-backup-${TS}"
  echo "==> 检测到现有非 Git 线上目录 ${TARGET_DIR}，正在安全原地绑定 Git（不会删除/复制 458MB public/uploads）..."
  mkdir -p "${PREGIT_BACKUP}"
  if [ -f "${TARGET_DIR}/.env" ]; then
    cp -a "${TARGET_DIR}/.env" "${PREGIT_BACKUP}/.env"
  fi
  if [ -d "${TARGET_DIR}/data" ]; then
    cp -a "${TARGET_DIR}/data" "${PREGIT_BACKUP}/data"
  fi
  echo "  - 已备份 .env 与 data/ 至: ${PREGIT_BACKUP}"

  git -C "${TARGET_DIR}" init -b main
  git -C "${TARGET_DIR}" remote add origin "${REPO_URL}"
  git -C "${TARGET_DIR}" fetch --all --prune
  echo "  - 正在同步跟踪的源码文件（.gitignore 内的 .env / data / public/uploads / storage 保持原样）..."
  git -C "${TARGET_DIR}" reset --hard origin/main
else
  mkdir -p "$(dirname "${TARGET_DIR}")"
  echo "==> 正在克隆仓库到 ${TARGET_DIR}..."
  git clone "${REPO_URL}" "${TARGET_DIR}"
fi

# ------------------------------------------------------------------------------
# Step 4: Optional persistent data migration from a separate OLD_SITE_DIR
# ------------------------------------------------------------------------------
if [ -n "${OLD_SITE_DIR}" ] && [ "${OLD_SITE_DIR}" != "${TARGET_DIR}" ]; then
  if [ ! -d "${OLD_SITE_DIR}" ]; then
    echo "[WARNING] 指定的旧站目录不存在: ${OLD_SITE_DIR}，跳过数据迁移。"
  else
    echo "==> 从旧站目录迁移持久化数据: ${OLD_SITE_DIR}"
    if [ -f "${OLD_SITE_DIR}/.env" ] && [ ! -f "${TARGET_DIR}/.env" ]; then
      cp -a "${OLD_SITE_DIR}/.env" "${TARGET_DIR}/.env"
      echo "  - 已复制 .env"
    fi
    if [ -d "${OLD_SITE_DIR}/data" ]; then
      mkdir -p "${TARGET_DIR}/data"
      cp -an "${OLD_SITE_DIR}/data/." "${TARGET_DIR}/data/"
      echo "  - 已复制 data/ (不覆盖已存在文件)"
    fi
    if [ -d "${OLD_SITE_DIR}/public/uploads" ]; then
      mkdir -p "${TARGET_DIR}/public/uploads"
      cp -an "${OLD_SITE_DIR}/public/uploads/." "${TARGET_DIR}/public/uploads/"
      echo "  - 已复制 public/uploads/ (不覆盖已存在文件)"
    fi
    if [ -d "${OLD_SITE_DIR}/storage" ]; then
      mkdir -p "${TARGET_DIR}/storage"
      cp -an "${OLD_SITE_DIR}/storage/." "${TARGET_DIR}/storage/"
      echo "  - 已复制 storage/ (不覆盖已存在文件)"
    fi
  fi
fi

# ------------------------------------------------------------------------------
# Step 5: Ensure .env and strong secrets exist (preserve existing PORT)
# ------------------------------------------------------------------------------
cd "${TARGET_DIR}"
mkdir -p "${TARGET_DIR}/data" "${TARGET_DIR}/public/uploads" "${TARGET_DIR}/storage" "${TARGET_DIR}/deploy"

if [ ! -f "${TARGET_DIR}/.env" ]; then
  cp "${TARGET_DIR}/.env.example" "${TARGET_DIR}/.env"
  if [ "${HAS_SYSTEMD_UNIT}" = "1" ]; then
    echo "==> 已根据 .env.example 创建 .env（保留 PORT=3001 以适配 mpm-portal.service）"
  else
    if grep -q '^PORT=' "${TARGET_DIR}/.env"; then
      sed -i 's/^PORT=.*/PORT=3000/' "${TARGET_DIR}/.env"
    else
      echo "PORT=3000" >> "${TARGET_DIR}/.env"
    fi
    echo "==> 已根据 .env.example 创建 .env 并设置 PORT=3000"
  fi
fi

set_env_var() {
  local key="$1"
  local val="$2"
  if grep -q "^${key}=" "${TARGET_DIR}/.env"; then
    sed -i "s|^${key}=.*|${key}=${val}|" "${TARGET_DIR}/.env"
  else
    printf '\n%s=%s\n' "${key}" "${val}" >> "${TARGET_DIR}/.env"
  fi
}

CURRENT_WEBHOOK_SECRET="$(grep '^GITHUB_WEBHOOK_SECRET=' "${TARGET_DIR}/.env" | head -n1 | cut -d'=' -f2- || true)"
if [ -z "${CURRENT_WEBHOOK_SECRET}" ] || [ "${CURRENT_WEBHOOK_SECRET}" = "replace-with-strong-random-hex-secret" ]; then
  WEBHOOK_SECRET="$(openssl rand -hex 32)"
  set_env_var "GITHUB_WEBHOOK_SECRET" "${WEBHOOK_SECRET}"
  echo "==> 已生成强随机 GITHUB_WEBHOOK_SECRET"
else
  WEBHOOK_SECRET="${CURRENT_WEBHOOK_SECRET}"
fi

CURRENT_SESSION_SECRET="$(grep '^ADMIN_SESSION_SECRET=' "${TARGET_DIR}/.env" | head -n1 | cut -d'=' -f2- || true)"
if [ -z "${CURRENT_SESSION_SECRET}" ] || [ "${CURRENT_SESSION_SECRET}" = "change-this-in-production" ]; then
  NEW_SESSION_SECRET="$(openssl rand -hex 32)"
  set_env_var "ADMIN_SESSION_SECRET" "${NEW_SESSION_SECRET}"
  echo "==> 已生成强随机 ADMIN_SESSION_SECRET"
fi

chmod 600 "${TARGET_DIR}/.env"

# ------------------------------------------------------------------------------
# Step 6: Install dependencies & build production bundle
# ------------------------------------------------------------------------------
echo "==> 安装依赖 (npm ci)..."
npm ci --no-audit --no-fund

echo "==> 构建前端与 TypeScript (npm run build)..."
npm run build

chmod +x "${TARGET_DIR}/deploy/"*.sh

# ------------------------------------------------------------------------------
# Step 7: Restart systemd service (or PM2 fallback) & verify health
# ------------------------------------------------------------------------------
LISTEN_PORT="$(grep '^PORT=' "${TARGET_DIR}/.env" | head -n1 | cut -d'=' -f2- || true)"
LISTEN_PORT="${LISTEN_PORT:-3001}"

if [ "${HAS_SYSTEMD_UNIT}" = "1" ]; then
  SVC_USER="$(systemctl show -p User --value "${SYSTEMD_SERVICE}" 2>/dev/null || true)"
  echo "==> 正在重启 systemd 服务 ${SYSTEMD_SERVICE} (User=${SVC_USER:-root})..."
  systemctl restart "${SYSTEMD_SERVICE}"
  sleep 2
  systemctl is-active "${SYSTEMD_SERVICE}"
  if [ -n "${SVC_USER}" ] && [ "${SVC_USER}" != "root" ]; then
    echo ""
    echo "[IMPORTANT] ${SYSTEMD_SERVICE} 以非 root 用户 (${SVC_USER}) 运行。"
    echo "为了让 Webhook 自动部署能免密拉取 GitHub 并重启服务，请确认："
    echo "  1) sudoers 免密重启权限（写入 /etc/sudoers.d/mpm-portal-deploy）："
    echo "     ${SVC_USER} ALL=(ALL) NOPASSWD: /bin/systemctl restart ${SYSTEMD_SERVICE}"
    echo "  2) ${SVC_USER} 用户可以读取 SSH Deploy Key 或将 Deploy Key 配置到该用户的 ~/.ssh/。"
  fi
else
  if pm2 describe mpm-portal >/dev/null 2>&1; then
    echo "==> 重新加载现有 PM2 进程 mpm-portal..."
    pm2 reload mpm-portal --update-env
  else
    echo "==> 使用 deploy/ecosystem.config.cjs 启动 PM2 进程..."
    pm2 start "${TARGET_DIR}/deploy/ecosystem.config.cjs" --update-env
  fi
  pm2 save
fi

if command -v curl >/dev/null 2>&1; then
  echo "==> 检查健康接口 http://127.0.0.1:${LISTEN_PORT}/api/health ..."
  curl -sf "http://127.0.0.1:${LISTEN_PORT}/api/health" && echo "" || echo "[WARNING] 健康检查未返回 200，请检查服务日志。"
fi

echo ""
echo "=================================================================="
echo "部署初始化完成！请完成最后一步 —— 在 GitHub 添加自动部署 Webhook："
echo ""
echo "  路径        : GitHub 仓库 -> Settings -> Webhooks -> Add webhook"
echo "  Payload URL : ${DOMAIN_URL}/api/deploy-webhook"
echo "  Content type: application/json"
echo "  Secret      : ${WEBHOOK_SECRET}"
echo "  Events      : Just the push event"
echo "  Active      : 勾选"
echo ""
echo "  查看自动部署日志:"
echo "    tail -f ${TARGET_DIR}/deploy/deploy.log"
echo "  查看服务日志:"
if [ "${HAS_SYSTEMD_UNIT}" = "1" ]; then
  echo "    journalctl -u ${SYSTEMD_SERVICE} -f"
else
  echo "    pm2 logs mpm-portal"
fi
echo "=================================================================="
