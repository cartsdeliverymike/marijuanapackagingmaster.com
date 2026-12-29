#!/usr/bin/env bash
set -Eeuo pipefail

# ==============================================================================
# Marijuana Packaging Master - Linux VPS (Ubuntu/Debian) FFmpeg Check & Installer
# Usage: bash deploy/setup-ffmpeg.sh
# ==============================================================================

run_privileged() {
  if [ "$(id -u)" -eq 0 ]; then
    "$@"
  elif command -v sudo >/dev/null 2>&1; then
    sudo "$@"
  else
    echo "ERROR: Please run as root or install sudo to install FFmpeg packages." >&2
    exit 1
  fi
}

echo "[FFmpeg Setup] Checking existing ffmpeg / ffprobe installation..."
if ! command -v ffmpeg >/dev/null 2>&1 || ! command -v ffprobe >/dev/null 2>&1; then
  if command -v apt-get >/dev/null 2>&1; then
    echo "[FFmpeg Setup] FFmpeg not found. Installing via apt-get (Ubuntu/Debian)..."
    run_privileged apt-get update -y
    run_privileged DEBIAN_FRONTEND=noninteractive apt-get install -y ffmpeg
  else
    echo "ERROR: apt-get not found. Please install ffmpeg manually via your distro package manager (e.g. dnf install ffmpeg)." >&2
    exit 1
  fi
else
  echo "[FFmpeg Setup] FFmpeg already installed: $(command -v ffmpeg)"
fi

echo "[FFmpeg Setup] Version:"
ffmpeg -version | head -n 2
ffprobe -version | head -n 1

echo "[FFmpeg Setup] Verifying required encoders (libx264 / libvpx-vp9 / libwebp):"
ENCODERS="$(ffmpeg -hide_banner -encoders 2>/dev/null || true)"

for codec in libx264 libvpx-vp9 libwebp; do
  if echo "${ENCODERS}" | grep -q "${codec}"; then
    echo "  [OK] ${codec} supported"
  else
    echo "  [WARN] ${codec} missing — H.264/WebP fallback rules apply automatically if omitted"
  fi
done

echo "[FFmpeg Setup] Ready! Restart PM2 if needed: pm2 reload all --update-env"
