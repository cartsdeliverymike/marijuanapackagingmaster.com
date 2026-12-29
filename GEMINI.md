# Project Engineering & 3D Visual QA Standards (`GEMINI.md`)

## 强制视觉自检与自我修复要求（Mandatory 3D Browser Self-Inspection Loop）

在向用户汇报任何涉及 **3D 实时包装渲染工作室（Interactive 3D Packaging Mockup Studio）** 或前端视觉/结构/动画改动任务完成之前，**绝不允许在写完代码后直接结束任务**。必须启动内置浏览器（`browser` subagent）在本地运行站点执行完整的「视觉截图验收 → 缺陷排查 → 代码自修 → 复测确认」闭环：

1. **控制台零报错检查**：
   - 打开 `http://localhost:3000`（或当前运行端口）对应的 **Interactive 3D Mockup Studio** 页面。
   - 检查浏览器 `Console` 控制台、页面未捕获异常（`pageerror`）及终端服务输出，确保没有任何 WebGL、Three.js、贴图加载或 `pdf.worker` 报错。

2. **多阶段关键帧 × 多视角截图验收**：
   - 依次切换全部 5 款包装盒型：
     - 折叠双插彩盒（`folding_tuck_end` / Folding Carton）
     - 天地盖精品硬盒（`rigid_lid_base` / Lid & Base Rigid）
     - 抽屉滑盖礼盒（`drawer_slide` / Drawer Slide Box）
     - 六边形异形展示盒（`specialty_hex_box` / Hexagonal / Tapered）
     - 圆柱安全纸管（`paper_tube` / Paper Tube）
   - 将组装进度条分别拖动/切换至 **`0%`（纯平面刀模）**、**`40%`（半折叠中间态）**、**`75%`（盖合关键帧）**、**`100%`（完整成品）**。
   - 在上述阶段通过鼠标拖拽旋转 3D 视角（**正面 Front**、**侧面斜 45° Three-Quarter**、**俯视 Top-Down**），对每个关键状态进行截图并由执行 Agent 亲自调用 `read_file` 审阅截图画面。

3. **细节缺陷主动排查清单（必须逐项核对）**：
   - **防穿模与防破面**：各个面片之间是否存在穿模（Clipping / Intersection）或共面闪烁破面（Z-Fighting）；
   - **严格父子层级同步**：烫金边框、贴图、盖子、插舌、徽章、拉手缎带在运动时是否 100% 跟随父级 `<group>` 同步移动，没有脱离或悬空；
   - **真实物理折叠逻辑**：折痕旋转轴心（Pivot）是否精准落在压痕边缘线，折叠顺序是否符合现实包装物理常识（例如先内折防尘翼与插舌预折 `90°`，再旋转主盖闭合并保留物理避让间隙）；
   - **贴图方向与质感**：印刷贴图（含本地 2× 光栅化 PDF 设计稿）文字方向是否正立（无倒置、无左右镜像反转），纸板厚度、倒角阴影与影棚光照是否自然。

4. **发现问题立刻自修**：
   - 只要在截图中发现任何上述视觉瑕疵或结构不合理之处，必须立即自行修改代码、重新运行 `npx tsc --noEmit && npm run build`、重启服务并重新截图复验，直至所有盒型在各个视角与组装进度下均通过审阅后再汇报完成。

## 发布流程（Publish to Production）

- **按需发布**：仅当用户明确说出“发布 / 上线 / 同步到服务器”时才执行推送；日常修改完成后不要自动 `git push`。
- **发布前校验**：先完成既有验证（`npx tsc --noEmit && npm run build`，若涉及 3D/前端视觉改动还需完成上方强制浏览器自检）。
- **执行发布**：运行 `powershell -ExecutionPolicy Bypass -File deploy/publish.ps1 -Message "<中文改动摘要>"`。
- **安全红线**：绝不提交或推送 `.env`、`.env.local`、`data/db.json`、`public/uploads/` 中的真实上传文件或任何密钥。
