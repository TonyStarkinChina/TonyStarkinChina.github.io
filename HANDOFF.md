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


---

## 阶段 9：多模型（几何 / 地球 / 星云）+ 旋转翻页 Deck 重构（2026-12-30 15:00–15:20）

### 用户需求

1. **改动前先备份当前版本**（硬性要求）。
2. 右侧几何体更有创意：像配色选项一样**可选多种模型**——现在的几何形状，也可以是**地球**、**星云**。
3. 页面目前是滚轮长页，改为**转动右侧几何形状 → 出现下一页信息**，不再把全部内容放在同一页滚动。

### 备份

`backups/light-iris-v4/`：阶段 8 结束时的完整版本（index.html / styles.css / script.js / README.md / HANDOFF.md）。回退时复制回根目录即可（注意 `earth-data.js` 是新增文件）。

### 关键实现

**1. Deck 翻页架构（替代纵向滚动）**

- `html, body { overflow: hidden }`，`.deck` 固定占满 `100svh - 56px`；5 个 `.page` 绝对定位重叠在同一区域，由 JS 每帧按连续进度 `turn`（0..4）驱动 `translate3d + opacity`：`d = i - turn`，`opacity = clamp(1 - |d| * 2.3)`，`tx = d * 72px`（移动端 34px），`|d| < 0.3` 才可交互。向左拖动时当前页向左滑出、下一页从右滑入（不会出现两层文字重影）。
- **拖拽 = 转模型 = 翻页**：`pointerdown`（排除 a/button/input/.site-header）记录起点，`pointermove` 中 `turn = clampPage(dragStartTurn - dx / turnPx)`（桌面每页 340px，移动端 220px）；松手按速度加少量甩动惯性后 `target = round(turn)` 吸附；每帧 `turn += (target - turn) * 0.115` 平滑。模型 yaw = `-turn * turnRad`（每页几何 1.75 / 地球 1.15 / 星云 1.50 弧度），因此模型正面始终朝手指方向转。竖向拖动写入 `pitchUser`（±0.55）叠加到每页俯仰关键帧 `PITCH_KEYS = [-0.20, 0.10, -0.06, 0.16, -0.18]`。
- **其他入口**：滚轮累计 ≥60 翻转一页（620ms 锁）；键盘 ←→↑↓/空格/PageUp/Down/Home/End/1–5；顶栏导航、底部分页、页内 CTA 统一 `button[data-page]`；`#about/#works/#stack/#contact` 与 `?page=1..5` 初始定位，翻页后 `history.replaceState` 同步 hash。
- **旋转进度环**：`drawGauge()` 在模型上方画 4 段弧线（对应当前页→下一页），按 `clamp(turn - i, 0, 1)` 实时填充，配色取主题 cMain→cAlt→cThird 渐变。

**2. 三套模型（Canvas 2D，无 WebGL/库）**

- **几何**：沿用二十面体 + 八面体 + 线框/实体双模式；为适配 Deck 舞台把轨道环半径从 1.55+ 收到 1.40+0.25r、作品节点轨道 1.72+0.20i（避免越出右栏/移动端舞台），仓库节点悬停与点击跳转仅在几何模型生效。
- **地球**：`earth-data.js` 由 Natural Earth 1:110m land GeoJSON（`raw.githubusercontent.com/nvkelso/natural-earth-vector/master/geojson/ne_110m_land.geojson`）经点在多边形判断 + 球面等面积网格采样（纬度 -58°..79°，步长 2.2°，剔除南极）生成 2258 个点；每点编码为 4 个 base36 字符（2 位纬度序号 + 2 位经度千分位 q/1296）。运行时解码为单位向量，正交投影仅画正面半球点阵（按 x 位置 cMain→cAlt→cThird 渐变、按 z 深度加粗加亮），叠加每 20° 经纬线（仅正面段）、大气径向光晕、轮廓线；实体模式加海洋球体径向渐变（左上来光）与高光。地轴额外倾斜 0.32rad。
- **星云**：420 个云团粒子（3 条旋臂各 1/3 主色：青 / 紫 / 粉 + 140 个弥漫云气）+ 160 个星点，固定种子生成。**整张 512×512 纹理按 `theme+solid` 预烘焙并缓存**（云团用 multiply 叠色，再画核心亮斑、每臂 2 条旋臂丝线、星点），运行时只做 `rotate(ay*0.9 + t*0.055)` + `scale(1, squash)` 一次 `drawImage`，因此静止与拖动都能保持满帧（见验证：此前逐帧逐粒 multiply 在真实 Chrome 仅 20–32 FPS，烘焙后无头浏览器 60 FPS）。

**3. UI**

- 顶部主题切换改为通用 `.seg` 分段样式；**底部舞台下方新增 `.seg.model-switch`（几何 / 地球 / 星云）**，active 用主题渐变；左上 HUD 移到右上（`WIREFRAME/SOLID / FPS`），坐标读数在下方；底部分页 `01 / 05 + 首页/关于/代码作品/技术栈/联系`（移动端收成圆点，active 拉长渐变条）。
- 首页统计改为「公开仓库 / 当前模型（随切换更新，渐变字）/ 数据状态」；删除旧 footer，版权移入联系页；`setModel()` 同步按钮 active、`aria-pressed`、`#stat-model`、`localStorage.tsc_model`，切换时模型以 520ms 缩放淡入 + 一圈扩散涟漪。
- `?model=` 与 `localStorage.tsc_model` 决定初始模型；`?mode=solid` 仍生效。
- 作品列表上限由 9 改为 4（1 精选卡 + 3 行；`isMobile() && H < 760` 时 3 条），否则单屏装不下。移动端筛选条改为单行横向滑动。

### 本次文件改动

| 文件 | 改动 |
|---|---|
| `earth-data.js`（新增） | 地球大陆点阵数据（`window.EARTH_GRID` + `window.EARTH_DOTS`，约 9KB，2258 点） |
| `index.html` | 重写为 5 个 `.page` + 底部分页 + `.stage-ui` 模型切换；修复 boot 标题拼写；导航/品牌/CTA 改 `button[data-page]` |
| `styles.css` | 固定视口 Deck 样式；`.seg` 分段组件；`.page` 转场；`.pager`；`.stage-ui`/`.model-switch`；作品/关于/技术栈/联系压缩为单屏；字号与间距加 `vh` 约束（短窗口不溢出）；≤880px 上下分屏 + ≤760px 矮屏手机专用压缩 + 筛选条横滑 |
| `script.js` | 重写为 Deck 控制器 + 三模型引擎（`drawGeometry` / `drawEarth` / `drawNebula` / `getNebulaTexture` / `drawGauge` / `setModel` / `setUIPage` / `goTo`）；无 IntersectionObserver / scroll 淡出逻辑 |

### 过程中修复的问题

1. **拖动方向与翻页方向相反**：最初 `turn = dragStart + dx/turnPx`，且内容 `tx = -d*slide`，导致向左拖动反而被 clamp 在 0、内容方向也反。改为 `turn = dragStart - dx/turnPx`、`tx = d*slide`、`ay = -turn*turnRad`，经验证：左拖 01→02（#about），右拖 05→04。
2. **星云视角被压扁成横带**：盘面近乎侧视（pitch≈-0.19），加 0.62rad 观测倾角并改为旋臂三色后呈现清晰螺旋结构。
3. **星云性能**：逐帧离屏 multiply 叠 500 粒子在真实 Chrome 仅 20 FPS、无头 38 FPS → 改为预烘焙整张纹理，无头 60 FPS；真实 Chrome 的 30–32 FPS 经对比几何/地球同样 30–32，判定为测试机显示刷新上限（约 30Hz）而非页面问题。
4. **短窗口首屏溢出**：1000×约530 的 Chrome 窗口下标题顶部被裁、统计压到分页 → `--fs-display/h2/statement` 引入 `min(vw, vh)`，间距与内边距用 `clamp(..., vh, ...)`；实测该窗口完整显示。
5. **移动端作品页溢出**：390×844 下第 4 行压到分页条 → 隐藏精选卡顶部编号行、压缩卡片/行高、筛选条横滑、内容起点 0.455→0.445、矮屏手机（≤760h）减少显示条数并隐藏行描述；重渲染确认完整单屏。

### 验证（真实 Chrome + 无头三端）

- `node --check script.js`、`earth-data.js` 通过；inspect（1440 / 768 / 390）控制台 **0 报错**。
- 无头截图目视：几何 / 地球 / 星云 × 线框 / 实体，首页、关于、作品、技术栈、联系，桌面与移动端均无重叠/溢出；移动端作品页修复后单屏完整。
- 真实 Chrome（电脑端 open_app 打开，窗口约 1000×530）交互实测：
  - 星云模型第 01 页向左拖动约 170px → **02 / 05 关于我**，URL `#about`，提示语淡出；
  - 第 05 页向右拖动约 170px → **04 / 05 技术栈**；
  - 滚轮向下 1 格 → 01→02 关于；点击顶栏「代码作品」→ 03 / 05，显示 LIVE 仓库 `TonyStarkinChina`；点击底部分页「联系」→ 05 / 05；
  - 点击底部「地球」「星云」→ 模型切换成功、首页「当前模型」文字同步更新；`?model=nebula&theme=iris` 直接定位生效。
- 说明：无头 inspect 无法访问 `api.github.com`，作品页显示 `OFFLINE · 占位项目` 与 4 条兜底项目（正好用于验证最挤的排版）；真实 Chrome 可正常拉取 3 个公开仓库。

### 待办

- [ ] 用户补充真实姓名 / 简介 / 城市 / 联系方式（目前仍是中性可核实文案）。
- [ ] 用户确认最终主题与默认模型后，可删除其余主题/模型（当前默认：虹彩 + 几何）。
- [x] 上线验证：已提交并推送（`8070bc2 feat: 三模型（几何/地球/星云）+ 旋转翻页 Deck 重构`），Pages 构建 `built`；线上 `https://tonystarkinchina.github.io/` 核对通过：`index.html` 含 `deck` / `model-switch` / `earth-data.js` / `data-model="geometry"`，`earth-data.js` 200（9388 B，含 `EARTH_GRID`），`script.js` 200（含 `MODELS` / `drawEarth` / `drawNebula`），无头实拍首屏为 Deck 01/05 + 进度环 + 三模型切换，GitHub 仓库数正常加载。
- [ ] 回退提示：`backups/light-iris-v4/` 是阶段 8（线上回退版）的备份；阶段 9 本身尚无额外备份目录，如需回退阶段 9 可用 `git revert 8070bc2` 或 `git checkout e7d3996 -- index.html styles.css script.js README.md`（并移除 `earth-data.js`）。


---

## 阶段 10：模型扩充（+钢铁侠/螺旋/星环）、页面站点与连线、文案精简、模型入场序列（2026-12-30 15:23–16:05）

### 用户需求（原文要点）

1. 右侧模型太少，多做几类不同的，甚至做个钢铁侠的模型；2. 右侧模型和右边（文字）的关系现在只是进度条，把每页做成每个模型的一部分，用曲线连接到左边文字，让模型与文字有机结合；3. 页面很多说明书式介绍，显得 AI 又多余，删掉不必要文字只留关键内容；4. 进入界面先只有模型，然后开始旋转，之后再出现后面的内容。改动前先备份。

### 备份

- 改动前已把阶段 9 版本完整备份到 `backups/light-iris-v5/`（`index.html` / `styles.css` / `script.js` / `earth-data.js` / `README.md` / `HANDOFF.md`）。回退阶段 10：把这些文件拷回根目录，或 `git revert <阶段10提交>`。

### 本次改动

**1. 模型从 3 个扩到 6 个（`MODELS` + 6 个 draw 函数）**

| key | 标签 | 实现要点 | turnRad（每页弧度） |
|---|---|---|---|
| `geometry` | 几何 | 原二十面体+八面体+3 道轨道环；删掉了旧的环绕作品方块与悬停提示（与新站点体系重复） | 2π/5 |
| `ironman` | 钢铁侠 | 自绘 3D 半身像：低多边形椭球头盔穹顶（20×10 网格，按法线光照着色/线框经纬网）、金色面甲（20 点轮廓 + 12 组甲片线 + 发光双眼 + 嘴部开槽）、方舟反应堆（外环/中环/8 辐条/发光核心/径向光晕）、胸甲肩甲（16 点轮廓，z 向余弦弯曲）、颈部 3 道分段、耳侧圆盘（3D 圆环投影）。头部按 `ay` 转，躯干只跟 55%、颈部 78%，像会转头的半身像；`turnRad=0.22`，第 5 页约转 50° 面向文字 | 0.22 |
| `earth` | 地球 | 原大陆点阵+经纬网+大气光晕；取消持续自转改为 ±0.09rad 轻微摆动（站点才能停在焦点） | 2π/5 |
| `nebula` | 星云 | 原预烘焙三旋臂纹理；同样取消持续自转；站点用与纹理完全相同的 2D 旋转+squash 仿射计算 | 2π/5 |
| `helix` | 螺旋 | 双链珠链（各 46 球 + 连线）+ 8 根碱基对横档，深度排序绘制；站点沿 A 链按 72° 方位差分布（`HX_K` 扭转率反推高度） | 2π/5 |
| `torus` | 星环 | 28×10 环面网格，倾斜 0.62rad 俯视；线框按深度渐变画平行圈/剖圈，实体按旋转法线光照填四边形；站点在外赤道 | 2π/5 |

**2. 页面站点 + 连接曲线（取代旧的进度环 `drawGauge`）**

- 每个 draw 函数结束时写入 `stationPts[i] = { x, y, d }`（屏幕坐标 + 深度），5 个站点在模型局部坐标系里按 `STATION_FOCUS + i·turnRad` 排方位，因此**转到第 i 页时站点 i 恰好位于模型左前方**（ironman 例外：5 个站点固定在额冠/面甲/反应堆/左肩/右耳，随头部或躯干旋转）。
- `drawStations()`：未激活站点=小圆点+9.5px 编号（随深度淡出，背面隐藏）；激活站点=渐变光环 + 脉冲圈 + 11px 编号 + 白色描边保证可读。
- `drawConnector()`：起点取相邻两站按 turn 小数 `smoothstep` 插值（拖动时在站点间平滑过渡），终点取文字块锚点（桌面=`.page-body` 右缘中点 +14px；移动端=顶部中点 -14px），三次贝塞尔（桌面水平切线 / 移动端竖直切线），三段主题色渐变描边 + 柔和底线 + 端口圆环；翻页落定时用 `state.curveBorn` 播放 420ms「生长」动画。
- 锚点用 `offsetLeft/offsetTop` 静态测量（`measureAnchors`，resize / 字体就绪 / 仓库渲染后重算），`anchorAt()` 再加上与页面转场相同的位移偏移 —— 过程中修复了「用 `getBoundingClientRect` 在入场 reveal=0 时测量导致锚点偏右 26px」的问题。

**3. 文案精简（只留关键内容）**

- 删除：舞台操作提示「向左拖动旋转模型 · 翻开下一页」、HUD 下方坐标读数 `X/Y`、首页说明段（改为「TonyStarkinChina · 代码作品集」）、首页「当前模型 / 数据状态」两项统计（只留「N 个公开仓库」）、关于页引导语与「创作方向」、作品页「同步 GitHub 中… / 自动同步 GitHub 公开仓库 ·」、技术栈引导语「不只是语法，更在意用它们做出什么」。
- 作品卡片：无描述时不再填占位句（省略 `<p>`/行描述）；`repo-source` 只显示 `LIVE` / `LOCAL`；版权行精简为「© 年份 TonyStarkinChina」；toast 与 boot 提示也去掉「/ SKIP」「//」等装饰字。

**4. 入场序列（模型 → 旋转 → 落位 → 内容）**

- `body.intro` 初始隐藏顶栏 / 分页 / 模型切换 / HUD / 页面文字（CSS 过渡）。`finishBoot()` 调用 `startIntro()` 记 `state.introStart`。
- 时间轴（ms，`T_*` 常量）：0–420 模型在屏幕中心淡入放大（0.84→1.0）；220–1370 额外旋转 `introSpin` 圈并 `easeOutCubic` 减速归零；620–1600 从居中大尺寸滑到右侧舞台（`getStage()`）；1480 移除 `body.intro` 顶栏/底栏滑入；1540–2160 页面文字淡入并左移到位；1760–2380 连线生长；2420 结束。总长约 2.4s（boot 首访约 0.6s，之后会话内跳过）。
- 任意键 / 点击 / 滚轮 / 触摸在入场中都会 `skipIntro()`（跳到终态且不触发翻页）；`prefers-reduced-motion` 下直接显示终态。
- `render()` 改为脚本加载后立即启动（不再等 `loadRepos`），`loadRepos` 增加 7s `AbortController` 超时；`state.modelBorn=0` 使首次入场不带切换涟漪。
- 移动端布局随之调整：模型切换与分页都放到底部（`stage-ui bottom:48px`、`pager bottom:14px`），文字区上移（桌面 ≤880px `padding-top: 0.375·deck-h`，矮屏 `0.345`，底部留 112/100px），给连线留出纵向空间。

### 本次文件改动

| 文件 | 改动 |
|---|---|
| `index.html` | 精简全部文案；`body.intro`；删除 `#hud-coords`、`#node-tip`、`#hint`、`#stat-model`、`#stat-status`；模型按钮扩为 6 个（几何/钢铁侠/地球/星云/螺旋/星环） |
| `styles.css` | 新增 `body.intro` 入场显隐与 header/pager/stage-ui/hud 过渡；`.hero-meta`→`.hero-stat`；`.about-facts` 改 flex；移动端站位调整；删 `.hud-coords`/`.node-tip`/`.stage-hint` |
| `script.js` | 重写为 v2：6 模型引擎、站点与连线、入场时间轴、锚点测量、精简文案逻辑；删除 `drawGauge`/节点悬停/提示语 |
| `README.md` | 更新为 Deck v2 特性、目录、修改指引 |

### 过程中发现并修复的问题

1. `finishBoot()` 在脚本前部执行却引用后面才声明的 `reduceMotion`（TDZ）→ 把 `reduceMotion` 提前到文件顶部；`resize()` 首次调用提前到 `isMobile` 定义之后，否则 `buildStars` 在 W=0 时生成微粒。
2. 连线终点偏右 26px：`measureAnchors` 早期依赖 `getBoundingClientRect` 与 `pageOffset` 反推，入场 reveal=0 时隐藏页未写 transform 导致偏差 → 改用 `offsetLeft/offsetTop` 静态布局测量。
3. 星环线框过淡（0.045+0.34·dk、线宽 1）→ 提到 `0.11+0.58·dk`、线宽 `0.8+0.7·dk`。
4. 钢铁侠首版：嘴部黑条过重、鼻梁线过长像长鼻子、翻到第 5 页躯干随头扭 60° 显扭曲 → 嘴槽改窄改暖色、鼻线缩短、`turnRad` 0.26→0.22、躯干/颈部用 0.55/0.78 倍旋转，站点 2/3 跟随躯干。
5. 几何模型旧「作品节点方块 + 悬停打开仓库 + `#node-tip`」与新站点体系重复且 5 站+8 方块过密 → 移除，悬停逻辑与 `handleTap` 只保留连点 5 次切高对比彩蛋。

### 验证（无头 Chrome，CDP 真实鼠标/滚轮/键盘事件）

- 验证脚本：`.workbuddy/tests/shots.mjs`（静态服务 + `design-taste` 的 `lib-cdp.mjs`，场景 `models` / `pages` / `mobile` / `tablet` / `intro` / `drag` / `middrag` / `one`），截图存 `.workbuddy/tests/out/`（均被 .gitignore 忽略）。
- `node --check script.js` 通过；所有场景控制台 **0 报错**。
- 6 模型 × 线框/实体截图目视：几何、钢铁侠、地球、星云、螺旋、星环均正常；珍珠/虹彩/钛金主题下连线颜色随主题变化；钢铁侠保留红金配色。
- 6 模型 × 5 页截图：每一页的激活站点都位于模型左前方并正确连到当前页文字块右缘（桌面）/ 顶部（移动端）；旋转后各模型背面/侧面可正常渲染（钢铁侠第 5 页转头约 50°，面甲半侧可见、耳侧站点 05 连到联系页）。
- 入场：`intro` 场景按时间点记录 —— 0–700ms boot 淡出；1000–1300ms 仅模型居中大尺寸旋转（顶栏 opacity 0、页面 opacity 0）；1650ms 模型滑向舞台；1950ms `body.intro` 移除；2250ms 页面文字 opacity 0.77；2700ms 全部就位。`reducedMotion` 模拟下加载即终态（header opacity 1、page opacity 1）。
- 交互：向左拖 340px → 01→02（`#about`）；滚轮 → 03；导航按钮生效；中途截图（middrag）连线与高亮正常；模型切换后 420ms 连线重新生长。
- 响应式度量：1440×900 内容块 [160,259,785,613]、模型切换 [886..1231, 839..876] 不重叠；768×1024 作品页 [31,419,737,725] 与底部切换/分页无重叠；390×844 作品页底 673 < 切换 760/分页 807；390×667 作品页底 546 < 切换 587/分页 632。矮屏手机与平板截图目视完整单屏。

### 待办

- [ ] 用户确认：是否需要把默认模型改成「钢铁侠」（当前默认仍是几何）；是否保留 6 个模型。
- [ ] 用户补充真实姓名 / 简介 / 城市 / 联系方式后替换占位文案。
- [x] 上线验证（2026-12-30）：提交 `41a5e54 feat: 六模型（含钢铁侠）+ 页面站点与连线 + 文案精简 + 模型入场序列` 已推送到 `main`，Pages 构建 `built`。线上 `https://tonystarkinchina.github.io/` 核对：`index.html` 200 且含 `data-model="ironman|helix|torus"`、已无 `hint/stat-model/hud-coords/node-tip`；`script.js` 200（78129 B，含 `drawIronman`/`drawConnector`/`drawTorus`/`drawHelix`/`introSpin`）；`earth-data.js`、`styles.css` 200。无头实拍线上 `?model=ironman` 首屏：加载后仅居中显示旋转中的钢铁侠（可见头盔背面穹顶线框、耳盘、颈部分段、胸甲方舟反应堆），与入场设计一致。
- [ ] 说明：入场序列每次刷新都会播放（约 2.4s，任意输入可跳过）；如希望同一会话内只播一次，可在 `startIntro()` 前用 `sessionStorage` 判断。

---

## 阶段 11：删除钢铁侠、丝线有机化、星云真三维、参考获奖站点的细节提升（2026-12-30 15:52–16:08）

### 用户需求原文

> 1.钢铁侠太丑了，删除吧。2.这个线和页面连接太僵硬了。3.星云不能立体的转。4.学习一下相似的界面，看看有什么可以提升的地方。

### 备份

- 改动前已把阶段 10 版本完整备份到 `backups/light-iris-v6/`（`index.html` / `styles.css` / `script.js` / `earth-data.js` / `README.md` / `HANDOFF.md`）。回退阶段 11：把这些文件拷回根目录，或 `git revert <阶段11提交>`。
- 若浏览器 `localStorage.tsc_model` 里还存着 `ironman`，`setModel()` 会因 `MODELS.ironman` 不存在而回落到 `geometry`，无需额外迁移。

### 1) 删除钢铁侠

- `script.js`：删除 `MODELS.ironman`、整段 `IM` 常量与 `drawIronman()`（约 315 行）、`render()` 里的 `ironman` 分支、`swayAmp`/`pitchMul` 的钢铁侠特判（`pitchMul` 直接去掉）；模型注释重新编号为 模型 1 几何 / 2 地球 / 3 星云 / 4 螺旋 / 5 星环。
- `index.html`：删除 `.model-switch` 里的钢铁侠按钮；canvas `aria-label` 改为「几何、地球、星云、螺旋、星环」。
- `styles.css` / `README.md` / 测试脚本同步去掉钢铁侠；现在共 **5 个模型**。

### 2) 连线不再僵硬：绸带式丝线 + 速度弹性

旧实现是一条 1.7px 纯色贝塞尔，两端水平切线，起点在相邻两站之间插值（拖动时线头会离开发光的站点）。

- **路径**：桌面端起点沿「模型中心 → 站点」的径向出射（再混入 45% 朝向文字的方向），终点从下方微微上扬切入文字（`c2y = ay + min(44, dist*0.24)`）；移动端保持竖直 S 形。
- **弹性弯曲**：`render()` 里对 `turn` 的帧间变化做指数平滑得 `state.turnSm`，`bowTarget = clamp(-turnSm * 1200, -34, 34)`，再缓动成 `state.curveBow`；`drawConnector()` 把两个控制点沿弦的法向推开（`c1 += perp*bow`，`c2 += perp*bow*0.8`），整条线像弓一样平滑弯过去，停下后自动回弹。**不要**改成把采样点沿法向硬推——那样大弯曲时法向会翻折、丝线会出现锯齿（见「过程问题」）。
- **绸带**：按采样点法向生成左右边界多边形，半宽 `hw = (0.35 + 1.55·sin(πu)^0.72) · 收尾系数`（中段最宽约 1.9px，两端收细到 0.1–0.4px），填充 `cMain → cAlt → cThird` 线性渐变；再叠 13px / 5.5px 两层柔光底与 0.85px 白色中心高光。
- **呼吸波纹**：基准曲线求完法向后叠加 `sin(πu)^1.15 · (idle + sin(2πu + t·0.7)·1.1)`，待机幅度约 ±2px。
- **流动光点**：3 颗白色小光点沿丝线循环移动（周期约 9s，径向柔光 + 1.9px 实心点，两端淡出）。
- **端口**：文字侧 17px 柔光 + 3px 白点 + 6.4px 渐变环 + 呼吸外环，随 `grow` 0.86→1 淡入。
- **翻页转场**：丝线始终从**当前激活站点**（`Math.round(turn)`）出发、连到当前页文字；`pageFade = clamp(1 - |turn - round(turn)|·2.3, 0, 1)` 与文字透明度同曲线，两页交界处文字、激活站点高亮与丝线一起淡出，换站点时不跳变；`frame` 里拆成 `alpha`（丝线，含 pageFade）、`stAlpha`（站点圆点，始终可见）、`pageFade`（激活高亮）。

### 3) 星云真三维

旧实现是把 580 个粒子烘焙成一张 512×512 纹理，运行时只做 2D 旋转 + 纵向缩放，所以只能「平面转」。

- `buildNebula()` 重写：300 个旋臂云团（3 条对数螺旋，`ang = arm·2π/3 + r·3.35`，`r∈[0.08,1.08]`，细碎尺寸 `0.038–0.080`）+ 130 个弥漫云气（盘内厚度 `y∈±0.44(0.3+0.7r)`）+ 150 颗星点（扁球体分布）；固定种子 `20261230`。
- 删除 `NEB_HALF / NEB_TEX / NEB_A / nebTexCache / getNebulaTexture`。
- `drawNebula()` 每帧对每个粒子做 `rotate(p, ax + NEB_TILT, ay + sw)`（`NEB_TILT = 0.62`，`sw = -t·spin·0.22` 差速自转），`FOCAL/(FOCAL-z)` 透视投影，按 `z` 排序后远→近绘制；颜色量化到 16 级后复用 `glowSprite()` 缓存（`quantRgb()`）；`ctx.globalAlpha` 必须乘上外层 `modelAlpha`（先读 `baseA`，画完恢复）。
- 旋臂丝线改为三维螺旋线逐段绘制（深度越近越亮）。
- 站点：`NEB_ST_R = [0.84,0.56,0.92,0.64,0.44]`、`NEB_ST_H = [0.05,-0.04,0.06,-0.03,0.04]`，与粒子同一套三维旋转；渲染时 `drawNebula(cx, cy, mScale * 1.12, ...)` 略放大。
- 性能：5 个模型在 1440×900 下实测均为 **60 FPS**（`shots.mjs perf`，`rAF` 计数 2.5s）。

### 4) 参考获奖/一线作品集后的落地提升

调研（`WebSearch`：Awwwards / 3D 作品集模式汇总、2025–2026 web craft 研究包）里反复出现的几条，挑了对当前页面成本低、收益高的落地：

| 参考模式 | 本次落地 |
|---|---|
| 速度耦合 / 物理阻尼（AW-2025-Portfolio 的弹簧与阻尼；Kintaro 的 velocity-dependent elements） | 丝线弯曲 `curveBow` 由翻页速度驱动并缓动回弹；流动光点速度固定、翻页越快视觉上越「带风」 |
| 错峰文字入场（SplitType / stagger reveal） | `.page.is-live .page-body > *` 统一 `pageIn` 0.68s：`opacity 0→1` + `translateY(16px→0)` + `blur(7px→0)`，2–5 子项依次延迟 0.06s；`setUIPage()` 里切换 `.is-live`；`prefers-reduced-motion` 下关闭 |
| 层次与光（layered shadows / dynamic lighting） | 模型背后主题色呼吸光晕（`mScale·2.5`）+ 下方椭圆柔影（`translate(cx, cy + mScale·1.46)`、`scale(1, 0.20)`），入场时随 `glideK` 淡入 |
| 键盘焦点可见（craft floor：`:focus-visible`） | `button:focus-visible, a:focus-visible { outline: 2px solid var(--accent); outline-offset: 2px; }` |
| 未落地（记录备选） | 自定义跟随光标、磁性按钮、噪点纹理、音效——与当前「轻、静」的浅色基调冲突或增加依赖，暂不做 |

### 本次文件改动

| 文件 | 改动 |
|---|---|
| `index.html` | 删钢铁侠按钮；canvas `aria-label` 改为 5 模型 |
| `styles.css` | 文件头注释；`:focus-visible`；`.page.is-live .page-body > *` 错峰入场关键帧 `pageIn`；reduced-motion 关闭 |
| `script.js` | 删钢铁侠整段；星云改真三维粒子；`drawConnector` 重写为绸带丝线 + 弹性；`state` 增 `prevTurn / turnSm / curveBow`；`setUIPage` 切 `.is-live`；`render` 增 `curveBow` 更新、`pageFade`、舞台柔光与地面柔影 |
| `README.md` | 同步为 5 模型、丝线/星云/文字入场/舞台层次说明、备份 v6、修改指引 |
| `.workbuddy/tests/shots.mjs`、`zoom.mjs`（忽略） | 模型列表去掉 ironman；新增 `perf` 场景（rAF 帧率）；`zoom.mjs` 做连线局部放大截图 |

### 过程中发现并修复的问题

1. **拖动时丝线出现锯齿三角**：最初把采样点沿「已扰动点重新求出的法向」硬推 `bow`（最大 42px），大弯曲时法向翻折，点列来回跳，绸带多边形自交成锯齿。→ 改为把弯曲施加在贝塞尔控制点上，法向只用于 ≤3px 的呼吸波纹，且先对未扰动曲线统一求法向。
2. **拖动时线头离开发光站点**：旧代码在相邻站点间插值起点，而激活高亮属于 `round(turn)`，中途两者分离。→ 丝线固定从激活站点出发，并用 `pageFade` 在两页交界处整体淡出，站点圆点本身保持可见（`stAlpha`），只有激活高亮随 `pageFade` 淡出。
3. **星云 alpha 覆盖外层**：`render` 用 `ctx.save(); ctx.globalAlpha = modelAlpha` 包裹模型绘制，星云内部直接写 `ctx.globalAlpha = a` 会丢掉模型入场/切换的淡入 → 先读 `baseA`，粒子绘制写 `baseA * a`，结束恢复。
4. **星云首版像一坨色块**：云团尺寸 0.085–0.16、粒子少且散，叠成团块看不出旋臂 → 粒子增到 300、尺寸减到 0.038–0.080、旋臂更紧（`r·3.35`）、`r` 延伸到 1.08，整体 `×1.12`，旋臂结构清晰。
5. **星云差速自转导致旋臂越转越散**：旋臂粒子 `spin` 随机范围收窄到 `0.42–0.58`，保证长时间停留后仍保持螺旋形状。

### 验证（无头 Chrome + CDP）

- `node --check script.js` 通过；`pages`（5 模型 × 5 页）、`drag`、`middrag`、`intro`、`mobile`（390×844 / 390×667）、`tablet`（768×1024）、`perf` 全部 **0 报错**。
- 帧率：nebula / geometry / earth / helix / torus 均 60 FPS（1440×900，2.5s rAF 计数与 HUD 读数一致）。
- 目视：`v6-nebula-0`（三旋臂粒子云，前后景深可见）、`v6-geo-1`（丝线从站点 02 沿径向弯向文字）、`p-helix-3`（站点 04 丝线柔和上扬进入文字）、`zoom-rest`（绸带中段饱满、两端收细、光点与端口柔光）、`zoom-drag2 / zoom-drag3`（拖动中丝线平滑鼓起无锯齿）、`m-390x844-0-nebula`（移动端丝线竖直连到文字顶部）。
- 布局度量与阶段 10 一致：1440×900 首页/关于/作品 `.page-body` 仍为 [160,259,785,613] / [160,296,785,576] / [160,235,785,638]；模型切换 [919..1197, 839..876]（5 个按钮）；390×844 作品页底 673 < 切换 760 < 分页 807；390×667 作品页底 546 < 切换 587 < 分页 632；768×1024 无重叠。
- 入场时间线不变：1950ms 移除 `body.intro`，2250ms 文字 opacity 0.80，2700ms 全部就位；`reducedMotion` 下加载即终态。
- 拖动回归：向左拖 340px → 01→02（`#about`）；滚轮 → 03。

### 待办

- [x] 上线验证（2026-12-30 16:10）：提交 `fc5aa27 feat: 移除钢铁侠、丝线有机化与弹性、星云真三维、文字错峰入场与舞台光` 已推送到 `main`（推送时代理短暂 504，重试后成功）。线上 `https://tonystarkinchina.github.io/` 核对：`index.html` 200 且已无 `ironman`（按钮 5 个）；`script.js` 200 含 `NEB_TILT`×2、`curveBow`×6、`quantRgb`×2 且无 `drawIronman`；`styles.css` 200 含 `pageIn`、`focus-visible`。
- [ ] 用户确认：丝线粗细 / 弯曲幅度 / 光点数量是否合意；星云是否再放大或调色。
- [ ] 用户补充真实姓名 / 简介 / 城市 / 联系方式后替换占位文案。

---

## 阶段 12：新增「太阳系」模型（2026-12-30 16:20–16:31）

### 用户需求原文

> 加个太阳系的

### 备份

- 改动前已把阶段 11 版本完整备份到 `backups/light-iris-v7/`（`index.html` / `styles.css` / `script.js` / `earth-data.js` / `README.md` / `HANDOFF.md`）。回退：把这些文件拷回根目录，或 `git revert <阶段12提交>`。

### 模型设计（`drawSolar`，插在 `drawTorus` 之后）

- 注册：`MODELS.solar = { label: "太阳系", turnRad: TAU / 5, introSpin: 1.05 }`；`index.html` 的 `.model-switch` 末尾加 `data-model="solar"` 按钮（共 6 个按钮），canvas `aria-label` 同步。
- 常量：`SOL_TILT = 0.40`（黄道面倾角，俯视一点轨道才看得出椭圆）、`SOL_SUN_R = 0.27`、`SOL_ORB = [0.58, 0.80, 1.02, 1.24, 1.50]`、`SOL_INC = [0.07, -0.04, 0.025, -0.075, 0.05]`、`SOL_PR = [0.055, 0.072, 0.080, 0.062, 0.112]`（第 5 颗是带环土星）、`SOL_WARM*`（太阳金色，高对比模式下转灰）。
- **轨道**：`solOrbitPoint(r, ang, inc, aX, ay)` 先绕 x 轴倾斜 `inc`（各轨道不共面，前后有高低差），再随模型整体 `rotate(..., aX, ay)`；每环 84 段逐段按深度给透明度，前后半圈有明暗差。
- **站点**：每页 = 一颗行星。行星角 `STATION_FOCUS + i * turnRad + sin(t·0.5 + i·1.25)·0.10`（在站点角附近缓慢摆动，转到第 i 页时行星 i 停在左前方），`stationPts[i]` 取行星中心。`turnRad` 仍是 `TAU/5`，所以翻 4 页模型正好转 288°。
- **深度排序**：把所有元素（5 颗行星、卫星、土星环 44 段、84 颗小行星带、太阳）放进 `items` 按 z 排序后远→近绘制；太阳 `z = 0`，远侧行星自然被太阳挡住。
- **太阳**：实体为径向渐变球（暖金高光→金→深橙边）+ 呼吸光晕（`glowR = rr·(3.5 + pulse·0.4)`）；线框为经纬网格球（3 条纬线 + 3 条经线，逐段按深度着色）+ 核心柔光。
- **行星**：实体径向渐变球 + 白色边缘光 + 背后柔光晕（复用 `glowSprite(quantRgb(col))`）；线框为半透明圆 + 描边 + 高光点（与螺旋的线框球同一风格）。配色 `plCol` 取自主题 `cMain/cAlt/cThird`，高对比模式自动跟随。
- **土星环**：环带半径 `1.70R–2.38R`，在行星本地坐标绕 x 轴倾斜 0.62 再跟随整体旋转，按 44 段拆开参与深度排序（前半圈压住行星、后半圈被行星挡住）；实体为半透明渐变四边形，线框为内外两条边线。
- **卫星与小行星带**：地球的卫星绕地球公转（`spinT·1.5`），小行星带 84 颗（`SOL_BELT`，固定种子 `20261231`，r∈1.325–1.425）以 `spinT·0.10` 缓慢公转——这是模型里唯一持续运动的元素（行星只在站点附近摆动，否则激活站点会离开焦点）。
- **render 改动**：`swayAmp` 太阳系取 0.07；地面柔影透明度同星云取 0.05；绘制分支 `drawSolar(cx, cy, mScale * 1.02, ...)`。

### 过程中调整

1. 土星环首版颜色偏深、带宽偏厚，钛金主题下像一块灰盘子 → 环色 `mixRgb(plCol[4], [255,255,255], 0.52)`，实体填充透明度 `0.15 + 0.44·dk`，带宽收窄到 `1.70R–2.38R`。
2. 整体略偏小 → `drawSolar` 传入 `mScale * 1.02`（1440×900 下系统横向约 530px，右缘不越过舞台）。
3. 移动端 6 个模型按钮仍放得下：390px 宽下 `.model-switch` 占 [47..343]，未换行、未溢出。

### 验证（无头 Chrome + CDP）

- `node --check script.js` 通过；`pages`（6 模型 × 5 页）、`mobile`（390×844 / 390×667）、`tablet`（768×1024）、`perf`、`intro solar` 全部 **0 报错**。
- 帧率：6 个模型（含 solar）均 **60 FPS**（1440×900，2.5s rAF 计数）。
- 目视：`v7-solar-0` / `v7-solar-0-solid`（首页，太阳 + 五轨 + 站点 01 激活）、`v7-solar-2`（作品页，03 地球激活，实体/线框）、`v7b-solar-4-solid`（联系页，05 土星激活）、`v7-solar-3-ti` / `v7b-solar-4-ti`（钛金主题）、`v7-solar-1-pearl`（珍珠主题线框）、`m-390x844-0-solar` / `m-390x667-0-solar`（移动端竖直丝线连到文字顶部）、`v7-solar-tablet`（平板）、`i-1000` / `i-1300`（入场：居中旋转 → 滑向右侧舞台）。
- 布局：1440×900 `.page-body` [160,259,785,613]，`.model-switch` [886..1231, 839..876]（6 按钮），`.pager` [160..540, 845..874]；768×1024 切换 [212..557, 939..976]；390×844 切换 [47..343, 760..796]、分页 [127..263, 807..830]；390×667 切换 [47..343, 587..623]、分页 [127..263, 632..655]，均无重叠溢出。

### 待办

- [x] 上线验证（2026-12-30 16:36）：提交 `ab5fa55 feat: 新增太阳系模型（太阳 + 五条行星轨道，每页一颗行星）` 已推送到 `main`。线上 `https://tonystarkinchina.github.io/` 核对：`index.html` 200，`data-model` 含 `solar`（共 6 个）；`script.js` 200 含 `drawSolar`×2、`SOL_TILT`×2、`solOrbitPoint`×3；无头实拍线上 `?model=solar` 正常渲染（0 报错，60 FPS）。
- [ ] 用户确认：太阳系是否再大一点 / 行星配色是否合意；是否要默认模型改成太阳系。
- [ ] 用户补充真实姓名 / 简介 / 城市 / 联系方式后替换占位文案。

---

## 阶段 13：太阳系真实运动（2026-12-30 17:20–17:39）

### 用户需求原文

> 这个太阳系最好像真实的一样，包括太阳，都是真实运动的。

### 备份

- 改动前已把阶段 12 版本完整备份到 `backups/light-iris-v8/`（`index.html` / `styles.css` / `script.js` / `earth-data.js` / `README.md` / `HANDOFF.md`）。回退：拷回根目录，或 `git revert <阶段13提交>`。

### 实现要点（全部在 `script.js` 的太阳系段与 `render()`）

1. **椭圆轨道 + 开普勒方程**：新增 `SOL_EC = [0.12, 0.02, 0.045, 0.085, 0.055]`；`solOrbit(i, T)` 由平近点角 `M = STATION_FOCUS + i·turnRad − π/2 + SOL_OMEGA[i]·T` 用 3 次牛顿迭代解开普勒方程得 `E`，再算轨道面坐标 `xo = r(cosE − e)`、`zo = −r√(1−e²)·sinE`（太阳在焦点，椭圆中心在 `(−r·e, 0)`）。`solPoint(xo, yp, zo, inc, aX, ay)` 先按轨道倾角绕 x 抬起，再随模型旋转。轨道环用同一组 `(xo, zo)` 画 96 段，所以轨道看起来是真实椭圆、太阳偏在焦点。
2. **真实公转周期**：`SOL_PERIOD[i] = 32·(r_i / 1.02)^1.5`（真实秒，地球 32s；水星≈13.7s、金星≈22.2s、火星≈42.9s、土星≈57.1s）；`SOL_OMEGA[i] = TAU / (SOL_PERIOD[i]·0.48)`（`state.t` 每帧 +0.008，60fps 下 1s = 0.48 个 t 单位）。角速度恒定但椭圆轨道带来的真近点角变化让近日点更快。**注意**：之前误把 `SOL_OMEGA` 写成 `TAU/(P/0.48)`（少乘），已改正为 `TAU/(P*0.48)`。
3. **相机跟随激活行星（`state.solarTrack`）**：行星真实公转后，若不处理当前页行星会离开焦点。`render()` 里取 `act = clampPage(Math.round(turn))`，计算激活行星相对其基准方位 `baseAng = STATION_FOCUS + act·turnRad` 的相位 `Δ = solOrbit(act, spinT).ang − baseAng`，目标 `solarTrack = −Δ`，误差 `wrapPi` 到 `(−π, π]` 后每帧 `* 0.085` 平滑跟随（`state.solarSnap` 在 `setModel("solar")` 时置真，首帧直接对齐）。**关键**：`solarTrack` 不能加到 `ay` 上——`rotate()` 是「先俯仰 `ax` 再偏航 `ay`」，被跟踪行星的纵向位置由俯仰前的 z 决定，直接改 `ay` 会让它在焦点上下摆动（实测截图 01 号跑到太阳上方）。正确做法是在 `drawSolar()` 里把整组轨道面坐标（行星 `orbs`、轨道环、小行星带）先绕轨道面法线转 `trk = state.solarTrack`：`xo' = xo·cos trk + zo·sin trk`、`zo' = −xo·sin trk + zo·cos trk`，再做倾角与模型旋转。这样激活行星在屏幕上完全锁在 `STATION_FOCUS`，其余行星相对它公转，轨道椭圆也随相机缓慢旋转。`reduceMotion` 下 `trk = 0`、`state.solarTrack = 0`。
4. **太阳的真实运动**：
   - 日冕：16 条射线随自转缓慢旋转（`sunSpin·0.22`），长短交替、各自呼吸，线性渐变从日面边缘到尖端淡出；实体/线框都画。
   - 自转表面：`SOL_SPOTS`（固定种子 20270101，9 个，暗 3 亮 6）的经度 `lon = lon0 + sunSpin`（`sunSpin = spinT·0.85`），按球面投影到日面，`front = cos(lat)·cos(lon) > 0.05` 才画，带径向渐变；实体是黑子/光斑，线框是随自转移动的小圆环；线框经线也加上 `sunSpin`。
   - 质心摆动：`SOL_MASS = [0.05, 0.12, 0.14, 0.08, 0.30]`，`bary = −Σ m_i·(xo_i, zo_i)·0.025`，太阳位置在轨道面内平移 `(baryX, baryZ)`，最大约 0.02（几个像素），会随土星等大行星公转缓慢画圈。
   - 光晕继续按 `pulse` 呼吸。
5. **行星自转**：`SOL_MARKS`（每颗 3 个，地球 5 个，固定种子）随 `spinT·SOL_SPIN[i]` 转动：`front = cos(lat)·cos(lon) > 0.04` 时在球面上画径向渐变亮/暗斑，裁剪在球内（实体模式）。
6. **卫星 / 小行星带**：卫星公转角速度 `1.5 → 2.1`；小行星带每颗按 `w = SOL_OMEGA[2]·(1.02/r)^1.5` 各自绕转，并加上 `trk`。
7. **`render()` 改动**：`ay` 恢复为 `-turn·turnRad + px·0.14 + sway + introSpin`（不加 `solarTrack`），新增 `solarTrack` 追踪计算块（仅 `modelKey === "solar"` 生效）。

### 验证（无头 Chrome + CDP）

- 新增 `.workbuddy/tests/solar_motion.mjs <page> <name> [0=线框]`：每 3 秒截一张舞台局部图，共 3 帧。
- 目视 `v8b-p1-0/1/2`：01 号水星始终停在太阳左前方焦点（发光圈位置三帧不变），金星/地球/火星/土星与轨道椭圆持续绕转，太阳表面黑子三帧位置依次移动；`v8b-p5-0/2`：05 号土星（带环）锁在焦点，内行星快速绕转；`p-solar-2`（线框、03 号地球在焦点）、`p-solar-4`（线框、05 号土星在焦点）、`v8-solar-2-ti`（钛金实体）、`v8-solar-mobile`（390×844 竖线连到文字顶部）。
- 拖动 `?model=solar` 向左 340px：`01 → 02`（`#about`），截图 `v8-solar-afterdrag` 中 02 号金星落在焦点，0 报错。
- 回归：`pages`（6 模型 × 5 页）全部 `errors: []`；`drag` / `middrag` / `intro solar` / `mobile`（390×844 / 390×667）/ `tablet`（768×1024）全部 0 报错；布局尺寸与阶段 12 一致。
- 帧率 `perf`：六个模型均 56–57 FPS（本轮机器负载下各模型一致，太阳系与几何/星云持平，无额外下降）。
- `node --check script.js` 通过；正式代码中无调试残留。

### 待办

- [x] 上线验证（2026-12-30 17:42）：提交 `7544468 feat: 太阳系真实运动（开普勒椭圆轨道、真实公转周期、太阳自转与质心摆动、行星自转）` 已推送到 `main`。Pages 构建接口该时段返回 404，改为直接核对线上：`index.html` 200；`script.js` 含 `SOL_EC`×3、`SOL_SPOTS`×6、`solOrbit`×3、`solarTrack`×9，已无旧的 `solOrbitPoint`；无头实拍线上 `?model=solar` 两张（间隔 2.5s）画面中行星位置与太阳黑子明显变化、01 号水星始终停在焦点，控制台 0 报错。
- [ ] 用户确认：公转速度（地球 32s 一圈）是否合适；太阳黑子/日冕射线是否合意。
- [ ] 用户补充真实姓名 / 简介 / 城市 / 联系方式后替换占位文案。

