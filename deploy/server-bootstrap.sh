#!/usr/bin/env bash
set -Eeuo pipefail

# ==============================================================================
# Marijuana Packaging Master - One-Time VPS Git + Auto-Deploy Bootstrap
# Usage:
#   bash deploy/server-bootstrap.sh <REPO_SSH_URL> [OLD_SITE_DIR] [NEW_DIR]
# Example:
#   bash deploy/server-bootstrap.sh git@github.com:yourname/mpm-portal.git /var/www/old-site /var/www/mpm-portal
# ==============================================================================

REPO_URL="${1:-}"
OLD_SITE_DIR="${2:-}"
NEW_DIR="${3:-/var/www/mpm-portal}"
KEY_PATH="${HOME}/.ssh/mpm_deploy_ed25519"
SSH_CONFIG="${HOME}/.ssh/config"

if [ -z "${REPO_URL}" ]; then
  echo "用法: bash deploy/server-bootstrap.sh <REPO_SSH_URL> [OLD_SITE_DIR] [NEW_DIR=/var/www/mpm-portal]"
  echo "示例: bash deploy/server-bootstrap.sh git@github.com:yourname/mpm-portal.git /www/wwwroot/site /var/www/mpm-portal"
  exit 1
fi

echo "==> 目标仓库: ${REPO_URL}"
echo "==> 部署目录: ${NEW_DIR}"
if [ -n "${OLD_SITE_DIR}" ]; then
  echo "==> 旧站目录: ${OLD_SITE_DIR} (仅复制 .env / data / public/uploads / storage)"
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

if ! command -v pm2 >/dev/null 2>&1; then
  echo "==> 未检测到 pm2，正在全局安装..."
  npm install -g pm2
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
# Step 3: Clone or update repository in NEW_DIR
# ------------------------------------------------------------------------------
if [ -d "${NEW_DIR}/.git" ]; then
  echo "==> ${NEW_DIR} 已是 Git 仓库，正在拉取最新 origin/main..."
  git -C "${NEW_DIR}" fetch --all --prune
  git -C "${NEW_DIR}" reset --hard origin/main
elif [ -d "${NEW_DIR}" ] && [ -n "$(ls -A "${NEW_DIR}" 2>/dev/null || true)" ]; then
  echo "[ERROR] 目录 ${NEW_DIR} 已存在且非空，但不是 Git 仓库。为安全起见已中止，请指定一个空目录作为 NEW_DIR。"
  exit 1
else
  mkdir -p "$(dirname "${NEW_DIR}")"
  echo "==> 正在克隆仓库到 ${NEW_DIR}..."
  git clone "${REPO_URL}" "${NEW_DIR}"
fi

# ------------------------------------------------------------------------------
# Step 4: Migrate persistent data from OLD_SITE_DIR (without overwriting backups)
# ------------------------------------------------------------------------------
if [ -n "${OLD_SITE_DIR}" ]; then
  if [ ! -d "${OLD_SITE_DIR}" ]; then
    echo "[WARNING] 指定的旧站目录不存在: ${OLD_SITE_DIR}，跳过数据迁移。"
  else
    echo "==> 从旧站目录迁移持久化数据: ${OLD_SITE_DIR}"
    if [ -f "${OLD_SITE_DIR}/.env" ] && [ ! -f "${NEW_DIR}/.env" ]; then
      cp -a "${OLD_SITE_DIR}/.env" "${NEW_DIR}/.env"
      echo "  - 已复制 .env"
    fi
    if [ -d "${OLD_SITE_DIR}/data" ]; then
      mkdir -p "${NEW_DIR}/data"
      cp -an "${OLD_SITE_DIR}/data/." "${NEW_DIR}/data/"
      echo "  - 已复制 data/ (不覆盖已存在文件)"
    fi
    if [ -d "${OLD_SITE_DIR}/public/uploads" ]; then
      mkdir -p "${NEW_DIR}/public/uploads"
      cp -an "${OLD_SITE_DIR}/public/uploads/." "${NEW_DIR}/public/uploads/"
      echo "  - 已复制 public/uploads/ (不覆盖已存在文件)"
    fi
    if [ -d "${OLD_SITE_DIR}/storage" ]; then
      mkdir -p "${NEW_DIR}/storage"
      cp -an "${OLD_SITE_DIR}/storage/." "${NEW_DIR}/storage/"
      echo "  - 已复制 storage/ (不覆盖已存在文件)"
    fi
  fi
fi

# ------------------------------------------------------------------------------
# Step 5: Ensure .env and strong secrets exist
# ------------------------------------------------------------------------------
cd "${NEW_DIR}"
mkdir -p "${NEW_DIR}/data" "${NEW_DIR}/public/uploads" "${NEW_DIR}/storage" "${NEW_DIR}/deploy"

if [ ! -f "${NEW_DIR}/.env" ]; then
  cp "${NEW_DIR}/.env.example" "${NEW_DIR}/.env"
  if grep -q '^PORT=' "${NEW_DIR}/.env"; then
    sed -i 's/^PORT=.*/PORT=3000/' "${NEW_DIR}/.env"
  else
    echo "PORT=3000" >> "${NEW_DIR}/.env"
  fi
  echo "==> 已根据 .env.example 创建 .env 并设置 PORT=3000"
fi

set_env_var() {
  local key="$1"
  local val="$2"
  if grep -q "^${key}=" "${NEW_DIR}/.env"; then
    sed -i "s|^${key}=.*|${key}=${val}|" "${NEW_DIR}/.env"
  else
    printf '\n%s=%s\n' "${key}" "${val}" >> "${NEW_DIR}/.env"
  fi
}

CURRENT_WEBHOOK_SECRET="$(grep '^GITHUB_WEBHOOK_SECRET=' "${NEW_DIR}/.env" | head -n1 | cut -d'=' -f2- || true)"
if [ -z "${CURRENT_WEBHOOK_SECRET}" ] || [ "${CURRENT_WEBHOOK_SECRET}" = "replace-with-strong-random-hex-secret" ]; then
  WEBHOOK_SECRET="$(openssl rand -hex 32)"
  set_env_var "GITHUB_WEBHOOK_SECRET" "${WEBHOOK_SECRET}"
  echo "==> 已生成强随机 GITHUB_WEBHOOK_SECRET"
else
  WEBHOOK_SECRET="${CURRENT_WEBHOOK_SECRET}"
fi

CURRENT_SESSION_SECRET="$(grep '^ADMIN_SESSION_SECRET=' "${NEW_DIR}/.env" | head -n1 | cut -d'=' -f2- || true)"
if [ -z "${CURRENT_SESSION_SECRET}" ] || [ "${CURRENT_SESSION_SECRET}" = "change-this-in-production" ]; then
  NEW_SESSION_SECRET="$(openssl rand -hex 32)"
  set_env_var "ADMIN_SESSION_SECRET" "${NEW_SESSION_SECRET}"
  echo "==> 已生成强随机 ADMIN_SESSION_SECRET"
fi

chmod 600 "${NEW_DIR}/.env"

# ------------------------------------------------------------------------------
# Step 6: Install dependencies & build production bundle
# ------------------------------------------------------------------------------
echo "==> 安装依赖 (npm ci)..."
npm ci --no-audit --no-fund

echo "==> 构建前端与 TypeScript (npm run build)..."
npm run build

chmod +x "${NEW_DIR}/deploy/"*.sh

# ------------------------------------------------------------------------------
# Step 7: Check port 3000 before starting PM2
# ------------------------------------------------------------------------------
if command -v ss >/dev/null 2>&1; then
  PORT_INFO="$(ss -ltnp 2>/dev/null | grep ':3000 ' || true)"
  if [ -n "${PORT_INFO}" ]; then
    MPM_PID="$(pm2 pid mpm-portal 2>/dev/null || true)"
    if [ -z "${MPM_PID}" ] || [ "${MPM_PID}" = "0" ]; then
      echo ""
      echo "[WARNING] 检测到 3000 端口当前已被旧网站进程占用:"
      echo "  ${PORT_INFO}"
      read -r -p "是否尝试停止占用 3000 端口的旧 PM2 进程？[y/N] " CONFIRM_STOP
      if [ "${CONFIRM_STOP}" = "y" ] || [ "${CONFIRM_STOP}" = "Y" ]; then
        if command -v pm2 >/dev/null 2>&1; then
          echo "当前 PM2 列表："
          pm2 list || true
          read -r -p "请输入要停止的旧 PM2 应用名（直接回车跳过手动处理）: " OLD_PM2_NAME
          if [ -n "${OLD_PM2_NAME}" ]; then
            pm2 delete "${OLD_PM2_NAME}" || true
          else
            echo "请手动停止占用 3000 端口的进程后，再执行: cd ${NEW_DIR} && pm2 start deploy/ecosystem.config.cjs --update-env && pm2 save"
            exit 0
          fi
        fi
      else
        echo "已取消启动。请手动停止旧进程后执行:"
        echo "  cd ${NEW_DIR} && pm2 start deploy/ecosystem.config.cjs --update-env && pm2 save"
        exit 0
      fi
    fi
  fi
fi

# ------------------------------------------------------------------------------
# Step 8: Start or reload PM2 process
# ------------------------------------------------------------------------------
if pm2 describe mpm-portal >/dev/null 2>&1; then
  echo "==> 重新加载现有 PM2 进程 mpm-portal..."
  pm2 reload mpm-portal --update-env
else
  echo "==> 使用 deploy/ecosystem.config.cjs 启动 PM2 进程..."
  pm2 start "${NEW_DIR}/deploy/ecosystem.config.cjs" --update-env
fi
pm2 save

echo ""
echo "=================================================================="
echo "部署初始化完成！请继续完成以下两步："
echo ""
echo "1) 设置开机自启（按屏幕提示复制执行 sudo 命令）:"
echo "   pm2 startup"
echo ""
echo "2) 在 GitHub 仓库中添加自动部署 Webhook:"
echo "   路径: GitHub 仓库 -> Settings -> Webhooks -> Add webhook"
echo "   Payload URL : https://<你的域名>/api/deploy-webhook"
echo "   Content type: application/json"
echo "   Secret      : ${WEBHOOK_SECRET}"
echo "   Events      : Just the push event"
echo "   Active      : 勾选"
echo ""
echo "3) 确认 Nginx 已将域名（含 /api/deploy-webhook）反向代理到 127.0.0.1:3000"
echo "   配置参考: ${NEW_DIR}/deploy/nginx.conf"
echo ""
echo "4) 查看自动部署日志:"
echo "   tail -f ${NEW_DIR}/deploy/deploy.log"
echo "=================================================================="
