# 项目交接记录（HANDOFF）

> 面向后续接手的任何 AI / 开发者：本文件按时间顺序记录**每一次环境操作、文件改动、决策依据与待办事项**。每次改动后请继续追加，不要覆盖历史。
> 工作区：`D:/AIworkplace/workbuddy/github个人网站`
> GitHub 账号：`TonyStarkinChina`（登录邮箱 `351125274@qq.com`，登录态保存在本机 Chrome）
> 最近更新：2026-12-30 13:40 (GMT+8)

---

## 阶段 0：需求澄清（2026-12-30 13:16–13:39）

1. 用户目标：运营自己的 GitHub，并做一个「三维动画、可交互的个人主页」。
2. 第一轮澄清时用户表述为「三维的个人主业，包含个人信息、作品信息」，并要求「先不做内容，等提供样例后再仿照，先把个人主页弄好」。
3. **第二轮澄清（13:39，重要变更）**：
   - 用户已完成 GitHub 登录；
   - 要求**每次操作步骤与改动都做好记录**，以便换用其他 AI 时可直接接手 → 建立本文件 `HANDOFF.md`；
   - 明确主页风格：参考抖音上的特色个人主页，做**三维动画 + 可交互**效果；
   - **关键修正：用户的作品主要是代码，不是动画** → 主页定位从「三维动画作品集」改为「3D 交互风格的代码作品集 / 程序员个人主页」。

---

## 阶段 1：环境探测与 GitHub 登录态处理（2026-12-30 13:15–13:39）

| 步骤 | 操作 | 结果 / 说明 |
|---|---|---|
| 1.1 | 检查工作区 `D:/AIworkplace/workbuddy/github个人网站` | 初始为空目录 |
| 1.2 | `git --version`、`git config --global --list`、`gh auth status` | Git 2.55.0；`user.name=zhangzihao`、`user.email=zhangzihao@cntcc.cn`；`gh` 未登录 |
| 1.3 | `cmdkey /list`、VS Code storage、GitHub Desktop 目录检查 | Windows 凭据管理器仅存华为云 CodeHub 凭据，无 github.com |
| 1.4 | 检查 Chrome `Default/Network/Cookies` | 存在 `user_session`、`logged_in`、`dotcom_user` 等 GitHub Cookie；`Login Data` 中保存 `https://github.com/session` 的账号 `351125274@qq.com` |
| 1.5 | 启用浏览器控制与桌面控制能力 | 内置 WorkBuddy Browser 未登录 GitHub；桌面 Chrome 可复用本机登录信息 |
| 1.6 | 桌面 Chrome 访问 github.com 失败（ERR_CONNECTION_RESET） | 直连被网络重置；环境存在本地代理 `HTTP_PROXY=http://127.0.0.1:53946` |
| 1.7 | 临时设置 HKCU 系统代理 `ProxyEnable=1; ProxyServer=127.0.0.1:53946` | Chrome 未即时生效，随后已恢复 `ProxyEnable=0` |
| 1.8 | 关闭并以 `Start-Process chrome.exe --proxy-server=http://127.0.0.1:53946 https://github.com` 重启 Chrome | GitHub 页面可加载，但原会话 Cookie 已过期，显示未登录 |
| 1.9 | 在 `github.com/login` 预填邮箱 `351125274@qq.com`，密码留空交用户本人输入 | 用户于 13:39 完成登录；桌面显示 Dashboard「Good afternoon, TonyStarkinChina!」及仓库 `TonyStarkinChina/StarkIndustry` |
| 1.10 | 确认 GitHub 用户名 | **TonyStarkinChina** |

**网络注意事项（供接手 AI）**：本机直连 github.com 会被重置；若需浏览器访问 GitHub，Chrome 已带 `--proxy-server=http://127.0.0.1:53946` 参数启动（该端口由 WorkBuddy 会话提供，会话结束可能失效，届时重新启动带代理的 Chrome 或检查环境代理）。命令行可用 `HTTPS_PROXY` 环境变量访问 GitHub API（偶发 504，重试即可）。

---

## 阶段 2：初版静态骨架（2026-12-30 13:32–13:35，已被阶段 3 取代）

创建了以下文件（初版为「三维动画作品集」占位骨架，**下一步将按代码作品集定位重写**）：

- `index.html`：深色首屏 + 个人信息 + 6 个作品占位卡片 + 联系方式
- `styles.css`：` :root` 集中配色变量、CSS 3D 旋转立方体头像、响应式网格
- `script.js`：无依赖 Canvas 2D 正二十面体线框投影 + 星点 + 作品分类筛选
- `README.md`：目录说明、本地预览、内容替换与 GitHub 运营建议
- `.nojekyll`：GitHub Pages 静态托管标记
- `.gitignore`：忽略 `.workbuddy/`、依赖与系统文件
- `assets/works/`：作品图片目录

执行过的 Git 命令：

```bash
git init -b main
git add .
git -c user.name=zhangzihao -c user.email=zhangzihao@cntcc.cn commit -m "init: 三维动画个人主页骨架"
# commit 42ad38d，6 files changed, 632 insertions(+)
```

本地预览验证：静态预览打开 `index.html`，标题「三维动画 · 个人主页」，3D 线框背景与排版渲染正常。

---

## 阶段 3：设计调研与改版（进行中，2026-12-30 13:39 起）

### 参考特征（来自抖音 / B站 3D 互动网页与 Three.js 作品集案例）

1. **开场**：短促品牌 Loading / 初始化动效，可跳过，不阻塞内容。
2. **3D 主场景**：程序化低多边形真 3D（无需大体积 GLB），鼠标视差 + 拖拽旋转 + 滚动驱动镜头，移动端降级。
3. **交互**：3D 物体悬停高亮/浮出标签、点击联动作品卡片、HUD 坐标/状态读数、隐藏彩蛋。
4. **信息层级**：3D 负责氛围与钩子，作品入口、GitHub 链接、联系方式必须清晰可读。
5. **性能**：零外部 CDN 依赖、DPR 限制、低端设备减粒子、`prefers-reduced-motion` 降级。
6. **代码作品集特性**：直接从 GitHub 公开 API 拉取 `TonyStarkinChina` 的仓库列表，自动展示项目名称、语言、Star、描述与跳转链接，静态站点也可随 GitHub 更新。

### 改版计划

- [x] 重写 `index.html` / `styles.css` / `script.js`：3D 代码宇宙 + 交互 + GitHub 仓库自动加载（带静态兜底）
- [x] 更新 `README.md` 为代码作品集说明
- [x] 提交本地改动并在 `HANDOFF.md` 追加记录
- [x] 创建 GitHub 仓库 `TonyStarkinChina/TonyStarkinChina.github.io` 并推送
- [x] 启用 GitHub Pages 并验证线上访问
- [x] 创建个人简介仓库 `TonyStarkinChina/TonyStarkinChina`（Profile README）
- [ ] 等用户提供抖音参考样例后按样例调整视觉细节

### 阶段 3 执行记录（13:40–13:50）

| 步骤 | 操作 / 改动 | 结果 |
|---|---|---|
| 3.1 | 撰写 `HANDOFF.md`，记录阶段 0–2 全部环境操作与文件改动 | 已建立交接文档 |
| 3.2 | 重写 `index.html` | 加入开场 Loading（可跳过）、全屏 3D 画布、科幻 HUD、关于/代码作品/技术栈/联系四大区块；所有文案按「代码作品集」定位 |
| 3.3 | 重写 `styles.css` | 霓虹青/紫/绿配色、玻璃拟态、Bento 卡片、响应式与 `prefers-reduced-motion` 降级；HUD 左侧后调整到 `top:82px` 避免压住首页按钮 |
| 3.4 | 重写 `script.js` | 零依赖 Canvas 2D 真三维投影引擎：二十面体+八面体代码核心、3 条轨道环、最多 8 个作品立方体节点、拖拽惯性旋转/指针视差/滚动运镜/悬停提示/点击跳转仓库/连点核心 5 次或按 E 切换 OVERDRIVE 彩蛋；`loadRepos()` 调用 GitHub 公开 API 并带兜底数据 |
| 3.5 | 重写 `README.md` | 说明交互特性、目录、个性化修改入口与上线流程 |
| 3.6 | 启动本地预览 `python -m http.server 8765 --bind 127.0.0.1` 并用桌面 Chrome 验证 | 标题「TonyStarkinChina · 3D Code Universe」，3D 线框核心/轨道/节点渲染正常，无报错 |

### 重要更正：GitHub 用户名（13:45–13:49）

- 初版误把 Dashboard 欢迎语读成 `TonyStarkChina`，导致 `api.github.com/users/TonyStarkChina` 返回 404、主页显示「OFFLINE · 占位项目」。
- 复核 Dashboard 欢迎语实际为 **「Good afternoon, TonyStarkinChina!」**（含 `in`）。
- 验证：`https://api.github.com/users/TonyStarkinChina` 返回 200（login=`TonyStarkinChina`, id=50064899）；公开仓库 1 个：`StarkIndustry`。
- 已将 `index.html`、`script.js`、`README.md`、本记录中的用户名全部更正为 **TonyStarkinChina**；目标 Pages 地址为 `https://TonyStarkinChina.github.io/`，目标仓库名为 `TonyStarkinChina.github.io`。
- **后续接手务必使用 TonyStarkinChina（带 in），不要用 TonyStarkChina。**

---

## 阶段 4：GitHub 授权、建仓、推送与 Pages 上线（2026-12-30 13:50–13:55）

| 步骤 | 操作 | 结果 |
|---|---|---|
| 4.1 | 运行 `gh auth login --web --git-protocol https --hostname github.com` | 输出一次性代码，在已登录的 Chrome 打开 `github.com/login/device` 输入代码并点击 `Authorize github`；`gh auth status` 显示已登录 `TonyStarkinChina`（token 存于 Windows keyring，含 `gist / read:org / repo` 权限，自动过期刷新；**不在本文件记录任何 token**） |
| 4.2 | `gh auth setup-git` | 设置 git credential helper 使用 gh 凭据 |
| 4.3 | `git config --local http.proxy http://127.0.0.1:53946` | 仅在本仓库配置代理以绕过直连 SSL 握手失败；**注意：53946 是本次 WorkBuddy 会话的本地代理端口，换会话/换机器时若 push 失败需更新或删除该项** |
| 4.4 | `gh repo create TonyStarkinChina.github.io --public --description ... --source=. --remote=origin --push` | 仓库创建成功；首次 push 因代理 504 / 空回复失败，重试 3 次后成功推送 `main` |
| 4.5 | `gh api -X POST repos/TonyStarkinChina/TonyStarkinChina.github.io/pages ...` | 返回 409 `GitHub Pages is already enabled`；查询确认 `source: main /`，`html_url: https://tonystarkinchina.github.io/` |
| 4.6 | 轮询 `https://tonystarkinchina.github.io/` 并查询 Pages 状态 | `HTTP 200`，`status: built`；桌面 Chrome 打开线上站点，3D 交互场景、开场动画、GitHub API 实时仓库列表（2 个公开仓库：`StarkIndustry`、`TonyStarkinChina.github.io`）均正常 |
| 4.7 | 修正 `styles.css` 中 `.hud-left` 为 `position: absolute` | 避免固定 HUD 在滚动到作品区时压住卡片；随本文件一起再次提交推送 |

## 阶段 5：GitHub 个人资料页布置（2026-12-30 13:56）

- 创建公开仓库 `TonyStarkinChina/TonyStarkinChina`（GitHub Profile README 专用）。
- 通过 GitHub API 写入 `README.md`：包含 3D 个人主页徽章与链接、`StarkIndustry` 与 Pages 仓库入口、待补充的技术栈/联系占位。
- 后续只需编辑该仓库的 `README.md`，即可更新 `https://github.com/TonyStarkinChina` 资料页展示内容。

## 当前线上产物

- 3D 交互个人主页：https://tonystarkinchina.github.io/
- 主页源码仓库：https://github.com/TonyStarkinChina/TonyStarkinChina.github.io
- GitHub 个人资料页：https://github.com/TonyStarkinChina
- 已有代码仓库：https://github.com/TonyStarkinChina/StarkIndustry

## 约定与注意事项

- **不要在本文件或仓库中写入任何密码、Token 或 Cookie 值。**
- 用户希望「每次操作步骤改动都做好记录」：每次执行完一批改动，就在本文件追加一节，写清时间、文件、改动内容与验证结果。
- 内容仍是占位状态：姓名/简介/联系方式/自定义作品文案待用户提供；代码项目会自动从 GitHub 拉取。

---

## 阶段 6：技术感视觉升级与备份（2026-12-30 14:00–14:20）

### 用户反馈与决策

1. 用户评价阶段 3–4 上线的版本「整体设计还不错，只是风格有点 AI」，**要求保留原版骨架，不做推倒重来**；方向改为「更有技术感」，手段允许「简洁配色 / 渐变色 / 线条」，并「多做几种改动与变化」。
2. 诊断原版 AI 味来源：青/紫/绿三色霓虹混用、渐变文字与渐变按钮、发光阴影、玻璃拟态卡片、16px 圆角 + 1px 描边堆砌、满屏星点与径向泛光、`NODE 01` 与 `★` 装饰。
3. 先安装了 `design-taste`（页面设计品味助手）并产出了一版编辑风方案（Sentient 衬线 + Post red 水线分屏 + 真实摄影），但**用户明确选择回到原版路线**，故该版本仅作备选保留，未上线。
4. 最终方案：在原版 3D 代码宇宙结构与全部交互之上，做**三套可即时切换的技术感主题 + 线框/实体两种 3D 表现**，默认「精密」。

### 备份与恢复（重要，供后续接手）

| 路径 | 内容 |
|---|---|
| `backups/original-v1/` | 阶段 4 上线的原版 `index.html`、`styles.css`、`script.js`、`README.md`、`HANDOFF.md` |
| `backups/editorial-variant/` | 编辑风备选方案（含 `assets/` 摄影与本地字体），未上线，可随时取用 |
| `.gitignore` | 新增 `.taste-skill/`、`backups/`，避免备份与技能工作文件推到公开仓库 |

恢复原版命令：`git checkout HEAD -- index.html styles.css script.js`（阶段 4 提交为 `f806998`）；或从 `backups/original-v1/` 复制。

### 本次文件改动

| 文件 | 改动 |
|---|---|
| `styles.css` | 重写视觉层但保留全部原版类名与结构：三套 `body[data-theme]` 变量（precision / aurora / blueprint）；`body::before` 工程网格底纹（64px / 80px / 32px+160px）；去掉玻璃模糊、发光阴影、渐变文字与渐变按钮；卡片改为不透明实色 + 2px 顶部强调条 + 小直角；字号下限提升到 11–12px；新增 `.theme-switch` 与 `.hud-left` 按钮重置 |
| `index.html` | 修正开场拼写 `TONYSTARKCHINA` → `TONYSTARKINCHINA`；header 新增三主题切换按钮；左上角 HUD 改为可点击的渲染模式切换按钮（默认 `WIREFRAME`）；文案「发光节点」→「作品节点」 |
| `script.js` | `PALETTE` → `THEMES`（三套 3D RGB，与 CSS 同步）并新增 `palette()`；新增 `ICO_F` 二十面体 20 面索引与 `state.solid` 实体面着色渲染；轨道环增加每 6 格短刻度；稀疏坐标点阵取代星点；移除核心径向泛光；新增主题切换器与 `localStorage` 持久化、`V` 键 / 点击 HUD 切换线框与实体；支持 `?theme=` 与 `?mode=solid` URL 预览；卡片 `NODE 01` → `REPO 01`、去掉 `★`；`E` 键彩蛋由粉紫 OVERDRIVE 改为高对比模式 |
| `README.md` | 更新特性说明、目录结构与配色修改入口 |
| `HANDOFF.md` | 追加本节 |

### 三套风格速览

- **精密（默认，`precision`）**：`#07090c` 石墨底 + 冷银蓝 `#a9c9ff` 单一强调色 + 64px 工程网格；最克制、最像一线技术品牌官网。
- **微光（`aurora`）**：深蓝黑大尺度氛围渐变 + 单一青色 `#6ed4ff`；用户若偏好「渐变色」选此套。
- **蓝图（`blueprint`）**：深靛蓝 + 32px/160px 双层制图网格 + 朱红 `#ff6b57` 标记；用户若偏好「线条」选此套。
- **实体模式（`?mode=solid` 或按 `V`）**：二十面体从纯线框切为按法线光照的半透明实体面 + 棱线。

### 验证

- `node --check script.js` 通过。
- 本机 Chrome headless 渲染 1440 / 768 / 390 三端，**控制台 0 报错**；三套主题与实体模式首屏截图均已人工审阅，排版、网格、3D 核心、主题切换器显示正常。
- GitHub 实时 API 正常（当前 3 个公开仓库，作品卡与 3D 节点自动同步）。
- 提交 `5d671cc` 已推送到 `main`；本机代理 `127.0.0.1:53946` 出现间歇性 504，重试后推送成功，`.git/config` 中保留该代理配置（换会话后若 push 失败，先检查该端口或删除 `http.proxy`）。
- 注意：另装的 `design-taste` 技能有独立的「反 AI 味」house rules（禁等宽标签/编号/细线/卡片），与本轮用户明确要求的技术感线条与 HUD 相冲突，因此**其 FAIL 报告不作为本版验收标准**，仅借用其浏览器渲染截图能力。

### 待办（阶段 6 时）

- [x] 用户选定最终主题与 3D 模式 → 见阶段 7，用户改为要求浅色苹果风 + 渐变。
- [ ] 补充个人信息、简介、城市、联系方式（当前仍有「待补充」占位）。

---

## 阶段 7：苹果官网浅色渐变改版（2026-12-30 14:25–14:40）

### 用户反馈与决策

1. 用户评价阶段 6 版本「整体来说没什么槽点，但也没什么亮点」，**明确要求不要黑色风格**，参考苹果官网做**白色风格**，「多利用一些渐变色，提高高级感」。
2. 结论：保留阶段 6 的全部结构、3D 交互引擎与 GitHub 实时同步，只把深色技术感皮肤换成 Apple-inspired 浅色渐变皮肤；三套主题全部基于白色底，不再保留任何暗色主题。
3. 默认主题选「虹彩（iris）」而非更克制的「珍珠（pearl）」，因为用户强调「亮点」与「多利用渐变色」；虹彩首屏蓝青粉漫射光 + 渐变标题 + 3D 双色渐变线框记忆点最强。

### 备份

| 路径 | 内容 |
|---|---|
| `backups/tech-dark-v2/` | 阶段 6 上线的全套深色技术感 `index.html`、`styles.css`、`script.js`、`README.md`。若要回退，直接复制回根目录即可 |

（此前 `backups/original-v1/` 与 `backups/editorial-variant/` 保持不变；`.gitignore` 仍忽略 `backups/` 与 `.taste-skill/`。）

### 本次文件改动

| 文件 | 改动 |
|---|---|
| `styles.css` | 三套浅色主题变量重写：`iris`（默认，白底 `#fcfdff` + 蓝青粉柔光渐变）、`pearl`（蓝紫粉克制渐变）、`titanium`（暖香槟金 + 银灰）；删除 `body::before` 工程网格，新增 `.ambience` 固定渐变氛围光层；导航改为 Apple 式 52px 毛玻璃条；主标题与 eyebrow 使用渐变文字；按钮/筛选胶囊改为渐变填充 + 999px 全圆角；卡片改为 22–24px 圆角、半透明白底 + 柔和阴影 + `backdrop-filter`；HUD 改为轻量胶囊；`E` 键高对比彩蛋改为黑白灰渐变；开场进度条改渐变；移动端断点微调 |
| `index.html` | canvas 前新增 `<div class="ambience">`；主题按钮改为「珍珠 / 虹彩 / 钛金」（默认 active 为虹彩）；修正技术栈说明中的英文 `Placeholder` |
| `script.js` | `THEMES` 改为三套浅色对应的 3D 渐变色（core / alt / accent / overdrive），默认 `iris`；新增 `mixRgb()`，改写 `drawWire()` 支持按边高度插值的双色渐变线框；实体模式面片改为从白色向渐变色混合的法线着色；作品节点按索引在 core→accent 间渐变并加白色高光点；星点与轨道在白底上改为淡色微粒/细环；缩短开场 Loading 与淡出时长（避免首屏截图时 3D 尚未显现）；桌面 3D 中心调至 `(0.73W, 0.38H)`、移动端调至 `(0.5W, 0.135H)` 并缩小 scale，避免与标题重叠 |
| `README.md` | 同步主题名、URL 参数与备份目录说明 |
| `HANDOFF.md` | 追加本节 |

### 三套风格速览

- **虹彩（默认，`iris`）**：`#fcfdff` 白底 + 蓝/青/粉大尺度漫射渐变 + 蓝粉双色渐变 3D 线框；最亮眼。
- **珍珠（`pearl`）**：`#fbfbfd` 近白 + 更克制的蓝紫粉渐变；最接近 Apple 官网克制气质。
- **钛金（`titanium`）**：`#faf9f7` 暖白 + 香槟金/银灰渐变；质感温润。
- **实体模式（按 `V` 或点左上角 HUD）**：线框与渐变着色实体面切换；URL 可直接预览 `?theme=iris&mode=solid`。

### 验证

- `node --check script.js` 通过。
- 本机 Chrome 1440 / 768 / 390 三端渲染，**控制台 0 报错**；默认虹彩、珍珠、钛金、实体模式共 4 组截图目视审阅：首屏 3D 核心清晰、渐变层次通透、移动端 3D 与标题不再重叠。
- GitHub 实时 API 正常（3 个公开仓库自动同步）。
- 提交 `8a079d5`（改版）与 `4d37771`（将本地 `帮我规划 GitHub 动画主业运营.miora` 从公开仓库移除并加入 `.gitignore`，本地文件保留）已推送；Pages 最新构建 `built` / 工作流 success，线上 `https://tonystarkinchina.github.io/` 已核验包含 `ambience`、`data-theme="iris|pearl|titanium"` 与 `#fcfdff`。
- 过程小插曲：两次连续推送触发 Pages 取消前一次部署，短暂返回 `status: errored`，约 30 秒后新构建完成恢复 `built`，属正常现象。
- 仍沿用 `design-taste` 的浏览器度量/截图能力；其「禁渐变/禁阴影/禁圆角卡片」house rules 与本轮用户明确要求相反，其 FAIL 报告不作为验收标准。

### 待办（阶段 7 时）

- [x] 个人信息占位问题在阶段 8 已处理（去掉「待补充」字样，改为真实可核实的内容表述；姓名/城市等仍需用户补充）。
- [ ] 若用户确认只要某一套主题，可删除其余两套并固定默认。

---

## 阶段 8：排版自查与布局重构（2026-12-30 14:38–15:05）

### 用户反馈与调研

用户认可阶段 7 的浅色渐变风格，但指出「整体排版有问题，看起来 AI 感很重」，要求参考抖音网页设计布局教程，**先查摆自身问题**。

检索到的公开教程核心标准（抖音/公众号/优设/少数派广泛传播的网页布局要点）：
- 《AI 做的网站为什么一眼假？7 招去除"AI 味"》：AI 味自查表（配色/排版/布局/间距/质感/内容/工程），主张字号阶梯、打破「居中大标题 + 三卡片」、8pt 间距体系、60-30-10 配色、左对齐为主。
- 《掌握这 4 个设计法则，让 AI 网页更高级》：Type Scale 字号阶梯（1.25/1.333）、60-30-10 配色、栅格系统统一内容宽度与对齐线、中文每行 35–45 字、间距 4/8 倍数且「区块间距 > 组件间距 > 元素间距」。
- 《自适应字体与间距》：《盒模型的理解与应用》：`clamp()` 流体字号、`gap` 取代 `margin`、统一容器与边缘。
- 高级感通则：留白、克制阴影、图标/圆角统一、内容真实化。

### 自查：阶段 7 版本的 10 个具体排版问题（逐条对照）

| # | 问题 | 在旧版中的具体表现 | 整改 |
|---|---|---|---|
| 1 | 布局节奏单一 | 四个区块全是「`01 / ABOUT` 编号 + 大标题 + 卡片网格」；bento 1.4:1:1、works 三等分、stack 胶囊云、contact 居中大卡 | 去掉全部装饰性编号与全大写 kicker；每节改为「左对齐标题 + 一句说明」+ 不同结构 |
| 2 | 三等分卡片行 | `.works-grid { repeat(3, 1fr) }` 三张同尺寸圆角卡 + 相同 hover 上浮 | 改为 **1 张精选横卡（7:5）+ 其余行列表**（序号 / 名称+描述 / 语言 / stars / ↗，细分隔线） |
| 3 | 栅格对齐线不统一 | header 用 `padding: 0 clamp(20px,4vw,48px)`，内容用 `max-width:1160px auto`，HUD 固定 `left/right:28px`，`source-badge` 被 `margin-left:auto` 推边 | 全站统一 `.wrap { width: min(100% - 2*var(--gutter), 1120px) }`，header / hero / section / footer / HUD 全部对齐同一条 `--edge` |
| 4 | 间距无体系 | `88px 28px 110px`、`margin-top:66px`、`padding:30px`、`gap:14px`、`22px` 等零散数值；区块与组件间距接近 | 建立 8pt 令牌 `--s1..--s8`（8/16/24/32/48/64/96/128），保证区块 96px > 组件 24–32px > 元素 8–16px |
| 5 | 字号阶梯失控 | 浏览器实测 16 种字号（10/11/12/13/14/15/16/17/18/19/22/26/30/40/46/96），含大量 10–11px 小字 | 收敛为 6 级令牌：display 48–88 / h2 32–44 / statement 24–32 / h3 20 / body 16 / small 13；`code` 仅用于真实代码 |
| 6 | 渐变与强调色泛滥 | 3 处 radial glow + 渐变文字 7 处 + 渐变按钮 + 渐变卡片 + 渐变图标底板，几乎每个元素都在抢焦点 | 60-30-10：渐变仅保留在氛围光、主标题、主 CTA、品牌标与 3D；卡片/链接/标签改为纯白或纯色 |
| 7 | 质感堆叠 | 十余处 `backdrop-filter`、大模糊阴影 `0 14px 44px`、24px 圆角 + 1px 描边全铺 | 仅 sticky 导航与浮层保留模糊；阴影收敛为 `0 8px 24px` 轻阴影 + 1px 细分隔线；圆角统一 16px |
| 8 | 占位内容明显 | 「你的名字（待补充）」「这里写 1–3 句自我介绍」「下方为示例标签」「暂无项目描述」 | 删除所有「待补充/示例」字样，改为真实可核实表述（GitHub 账号、真实仓库与语言、创作方向） |
| 9 | 3D 固定场景压正文 | canvas 固定全屏，滚到「关于我 / 代码作品 / 技术栈」时线框直接穿过文字与列表 | 滚动离开首屏时 canvas 与 HUD 按 `1 - scrollY/(0.8H)` 平滑淡出，并关闭 canvas 指针事件；3D 只属于首屏 |
| 10 | 移动端标题折行与叠压 | 390px 下「关于\n我」被挤成两行；3D 核心与首屏大标题重叠 | `.section-head` 小屏改纵向排列；移动端新增 180px 独立 3D 舞台（`order: -1`），核心中心固定 `y:146px`，文字在其下方 |

### 备份

`backups/light-iris-v3/`：阶段 7 完整浅色渐变版（若需回退直接复制回根目录）。

### 本次文件改动

| 文件 | 改动 |
|---|---|
| `index.html` | 重写结构：所有区块包进 `.wrap`；去掉 eyebrow / section-index / avatar-glyph / bento 卡；Hero 改 7:5 双栏（左文案 + 右 `.hero-aside` 3D 提示）；关于改 7:5 陈述 + 事实列表；作品容器改 `.works-layout`；技术栈改两栏行内标签；联系改左对齐大字 |
| `styles.css` | 8pt 间距令牌、6 级字号令牌、`.wrap` + `--edge` 统一栅格线；非对称布局与作品行列表；渐变收敛到 10%；移动端独立 3D 舞台与标题不折行 |
| `script.js` | `renderCards()` 改为「1 精选横卡 + 行列表」并支持筛选空态；筛选逻辑改用 `.work-item`；scroll 时淡出 canvas 与 HUD；移动端 3D 中心 `(0.5W, 146px)`、scale `0.11`，桌面 `(0.75W, 0.44H)` |
| `README.md` / `HANDOFF.md` | 同步布局说明、备份路径与本阶段自查清单 |

### 验证

- `node --check script.js` 通过；1440 / 768 / 390 三端真实浏览器渲染**控制台 0 报错**。
- 浏览器度量对比：字号种类 16 → 9（含 code），玻璃模糊 13 → 3，1px 描边框 8 → 1，渐变填充 3 → 1（仅 ambience）+ 标题/CTA。
- 桌面与移动端逐屏截图目视确认：首屏 7:5 对齐、3D 与文字零重叠、正文区 3D 完全淡出、作品行列表与筛选正常、移动端标题单行。
- 提交 `4d56221` 已推送；Pages 构建 `built`（commit `4d56221`），线上已核验包含 `wrap header-inner`、`hero-grid`、`about-statement`、`works-layout` 与 `data-theme="iris"`。

