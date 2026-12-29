# 自动部署与日常发布指南（GitHub → Linux VPS Webhook）

本项目已配置好完整的「本地开发 → 推送 GitHub `main` 分支 → 服务器 Webhook 自动拉取、构建、自动重启 `mpm-portal.service`（systemd，或 PM2 兜底）」流水线，同时严格保护线上的数据库与用户上传媒体文件。

---

## 一、一次性初始化配置

### 1. GitHub 仓库
- 仓库地址：`https://github.com/cartsdeliverymike/marijuanapackagingmaster.com.git`
- SSH 地址：`git@github.com:cartsdeliverymike/marijuanapackagingmaster.com.git`

### 2. 在 VPS 服务器上执行原地绑定与初始化脚本
首次推送完成后，SSH 登录你的 Linux VPS，直接运行：

```bash
bash /var/www/mpm-portal/deploy/server-bootstrap.sh \
  git@github.com:cartsdeliverymike/marijuanapackagingmaster.com.git \
  /var/www/mpm-portal
```

（若 `/var/www/mpm-portal/deploy/server-bootstrap.sh` 尚不存在，先用 `scp` 上传该脚本或手动在服务器上创建后运行。）

脚本会自动完成：
1. 检查 `git`、`node`（要求 ≥ 20）、`npm`、`flock`、`openssl` 与 `systemd` (`mpm-portal.service`)。
2. 生成服务器专用只读 Deploy Key，并暂停提示你将公钥添加到 **GitHub 仓库 → Settings → Deploy keys**。
3. 在 `/var/www/mpm-portal` **安全原地绑定 Git**（先备份 `.env` 与 `data/` 到 `/var/www/mpm-portal-pregit-backup-<时间戳>/`，不会删除或重复复制 458 MB 的 `public/uploads/`）。
4. 自动生成强随机 `GITHUB_WEBHOOK_SECRET` 与 `ADMIN_SESSION_SECRET`（保留原有 `PORT=3001`）。
5. 执行 `npm ci`、`npm run build`，自动重启 `mpm-portal.service` 并检测 `http://127.0.0.1:3001/api/health`。

### 3. 在 GitHub 配置 Webhook
脚本结束时会在终端打印一个随机 `Secret`。进入 **GitHub 仓库 → Settings → Webhooks → Add webhook** 填写：
- **Payload URL**：`https://marijuanapackagingmaster.com/api/deploy-webhook`
- **Content type**：`application/json`
- **Secret**：粘贴脚本打印的 `GITHUB_WEBHOOK_SECRET`
- **Which events would you like to trigger this webhook?**：选择 **Just the push event**
- 勾选 **Active** 并保存。

> 你的 Nginx 已将 `marijuanapackagingmaster.com` 的 `/` 全部反向代理至 `127.0.0.1:3001`，因此 `/api/deploy-webhook` 可直接转发到位。

---

## 二、日常发布（按需上线）

每次修改验证完成后：
- **方式 A（推荐）**：直接对助手说 **"发布"** 或 **"上线"**，助手会完成检查并执行发布脚本。
- **方式 B（手动命令）**：在项目根目录 PowerShell 运行：
  ```powershell
  npm run publish:site -- -Message "本次修改说明"
  ```

发布脚本会自动执行：`npx tsc --noEmit` → `npm run build` → `git add -A` → `git commit` → `git push origin main`。推送后 **1–3 分钟** 内，服务器 Webhook 会自动完成拉取、安装依赖、构建与 PM2 热重载。

---

## 三、同步范围说明（重要）

| 会同步到线上 | 不会同步（线上独立保留） |
| :--- | :--- |
| 前端代码 (`src/`)、后端服务 (`server/`)、配置与部署脚本 (`deploy/`) | 线上 `.env`（密钥与环境变量） |
| 默认静态演示素材 (`public/media/`) | 线上 `data/`（后台编辑的产品、询盘、全站设置、用户账号） |
| 依赖清单 (`package.json` / `package-lock.json`) | 线上 `public/uploads/` 与 `storage/`（后台与买家上传的图片/视频/图纸） |

> 本地后台修改的业务内容不会覆盖线上数据；如需修改线上产品、文案或上传图片，请直接登录**线上域名 `/admin`** 操作。

---

## 四、查看进度与排错

- **查看自动部署日志**：
  ```bash
  tail -f /var/www/mpm-portal/deploy/deploy.log
  ```
- **查看网站运行日志**：
  ```bash
  journalctl -u mpm-portal.service -n 100 -f
  ```
- **检查 Webhook 推送状态**：进入 **GitHub 仓库 → Settings → Webhooks → Recent Deliveries**，正常推送应返回 `202 Accepted`。

---

## 五、回滚方案

- **数据回滚**：每次 `auto-deploy.sh` 运行前都会自动将 `storage/`、`data/`、`public/uploads/` 快照备份至 `/var/www/mpm-portal/deploy/backups/`（保留最近 **10 份**）。
- **代码回滚**：本地执行 `git revert <有问题CommitSHA>`，然后重新发布（`npm run publish:site -- -Message "Revert ..."`），服务器会自动回退构建上线。
