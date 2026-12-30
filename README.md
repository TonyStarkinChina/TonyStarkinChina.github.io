# TonyStarkinChina · Interactive 3D Code Universe

一个**可交互的三维动画个人主页**，用于展示代码作品。纯原生 HTML / CSS / JavaScript，零外部依赖，托管在 GitHub Pages。

## 交互特性（参考抖音 / B 站 3D 互动网页做法）

- **开场初始化动效**：短促 Loading，可跳过，同会话回访自动略过。
- **拖拽旋转 3D 代码核心**：正二十面体 + 八面体嵌套渐变线框，带惯性、鼠标视差；3D 只属于首屏，滚出后平滑淡出，正文排版不被图形干扰。
- **3D 作品节点**：立方体沿轨道环绕，悬停浮出项目标签，点击直接打开对应 GitHub 仓库。
- **代码作品自动同步**：前端调用 GitHub 公开 API 拉取 `TonyStarkinChina` 的仓库列表；版面为「1 张精选横卡 + 行列表」，支持按语言筛选；API 不可用时降级为内置项目。
- **排版体系**：8pt 间距令牌、6 级字号阶梯、统一 1120px 内容栅格与边缘、左对齐为主，渐变仅用于氛围光/主标题/主 CTA（约 10% 强调面积）。
- **三套苹果风浅色渐变主题（可实时切换）**：虹彩（默认，白底 + 蓝青粉柔光渐变）、珍珠（更克制的蓝紫粉）、钛金（暖香槟金 + 银灰），选择保存在浏览器本地。
- **线框 / 实体双模式**：点击左上角 HUD 或按 `V` 切换 3D 核心的渐变线框与渐变实体视图。
- **HUD + 彩蛋**：轻量胶囊读数；连点 3D 核心 5 次或按 `E` 切换高对比模式。
- **URL 预览**：`?theme=iris`、`?theme=pearl`、`?theme=titanium`、`?mode=solid` 可直接打开指定风格。
- **移动端与无障碍降级**：小屏减粒子、降低核心尺寸、支持触屏拖拽与 `prefers-reduced-motion`。

## 目录结构

```text
.
├── index.html          # 页面结构（开场 / 3D 画布 / 关于 / 代码作品 / 技术栈 / 联系）
├── styles.css          # 设计令牌（8pt 间距 / 6 级字号 / 栅格）+ body[data-theme] 三套浅色主题
├── script.js           # CONFIG / THEMES 区可改用户名、技术栈、三套 3D 配色、兜底项目
├── HANDOFF.md          # 交接记录：每一步环境操作、文件改动、决策、自查清单与待办（换 AI 接手必读）
├── backups/            # 本地备份：original-v1、editorial-variant、tech-dark-v2、light-iris-v3
├── .nojekyll           # GitHub Pages 静态托管标记
└── assets/works/       # 预留作品图片目录
```

## 本地预览

```bash
python -m http.server 8000
# 浏览器打开 http://localhost:8000
```
也可直接用浏览器打开 `index.html`（GitHub API 请求在 `file://` 下可能受 CORS 影响，建议用本地服务器）。

## 个性化修改（等用户提供样例后按此改版）

1. **个人信息**：`index.html` 的 `#about` 区块（姓名、身份、城市、状态）。
2. **配色与视觉风格**：`styles.css` 的 `body[data-theme]`（iris / pearl / titanium）+ `script.js` 的 `THEMES`（3D 同步渐变配色）。
3. **技术栈**：`script.js` 顶部的 `TECH_STACK` 数组。
4. **作品展示规则**：`script.js` 的 `loadRepos()`（排序、过滤 fork、数量上限 9、3D 节点上限 8）。
5. **联系方式**：`index.html` 的 `#contact` 区块。
6. 每做完一次改动，请在 `HANDOFF.md` 追加记录。

## 更新上线

```bash
git add .
git commit -m "update portfolio"
git push
```
推送后约 1–2 分钟，GitHub Pages 自动更新 `https://TonyStarkinChina.github.io/`。

## GitHub 运营建议

- `<用户名>.github.io`：个人主页门面（本仓库）。
- `<用户名>` 仓库的 `README.md`：GitHub 个人资料页自动展示的简介卡片。
- 每个代码项目独立仓库 + 完善 README / 截图 / Demo 链接，再由主页自动聚合展示。
