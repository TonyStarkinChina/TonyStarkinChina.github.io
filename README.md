# TonyStarkinChina · Interactive 3D Code Universe

一个**可交互的三维动画个人主页**：右侧是一台「立体翻页装置」，转动三维模型（几何 / 地球 / 星云）即可翻到下一页；作品以代码项目为主。纯原生 HTML / CSS / JavaScript，零第三方依赖，托管在 GitHub Pages。

线上地址：https://tonystarkinchina.github.io/

## 交互特性（Deck 版）

- **旋转翻页，取代滚轮长页**：共 5 页（首页 / 关于 / 代码作品 / 技术栈 / 联系），每页占满一屏。在画面上按住**向左拖动** → 模型跟着手指转动，内容随旋转进度向左滑出、下一页从右侧滑入；松手自动吸附到最近一页。向右拖动回到上一页。
- **三种替代操作**：滚轮 / 触控板翻页；键盘 `←` `→` `↑` `↓` `空格` `PageUp/Down` `Home/End` 或数字 `1–5`；点击顶部导航、底部分页标签或页内按钮。URL 会同步为 `#about` / `#works` / `#stack` / `#contact`，可直接分享定位。
- **三套可切换的三维模型**（底部舞台的「几何 / 地球 / 星云」，与主题选项同样式，选择本地记忆）：
  - **几何**：正二十面体 + 八面体嵌套线框，轨道上环绕 GitHub 仓库节点（悬停显示项目，点击直达仓库）。
  - **地球**：2258 个大陆点阵（Natural Earth 1:110m 等面积采样）+ 经纬网 + 大气光晕，按主题渐变着色。
  - **星云**：三旋臂云气 + 星点，离屏预烘焙纹理，随旋转转动并缓慢自转。
- **旋转进度环**：围绕模型的 4 段弧线对应 4 次翻页，随拖动实时填充。
- **代码作品自动同步**：前端读取 GitHub 公开 API（`TonyStarkinChina`），单页展示「1 张精选横卡 + 最多 3 行」，支持按语言筛选；API 不可用时降级为内置占位项目。
- **三套苹果风浅色渐变主题**：虹彩（默认）/ 珍珠 / 钛金，3D 配色随主题同步；线框 / 实体双模式（按 `V` 或点右上角 HUD）。
- **彩蛋**：连点模型 5 次或按 `E` 切换高对比模式。
- **URL 参数**：`?theme=pearl|titanium`、`?model=geometry|earth|nebula`、`?mode=solid`、`?page=1..5`。
- **响应式**：桌面右侧舞台 + 左侧内容；≤880px 上方舞台 + 下方内容；矮屏手机会压缩舞台并减少作品行数，筛选标签横向滑动而非换行溢出。

## 目录结构

```text
.
├── index.html          # 5 个全屏页面 + 顶栏 / 底部分页 / 舞台模型切换
├── styles.css          # 设计令牌（8pt 间距 / 字号 / 栅格）+ body[data-theme] 三套浅色主题 + 视口高度自适应
├── script.js           # CONFIG / THEMES / MODELS / PAGES；Canvas 2D 引擎；Deck 翻页控制器
├── earth-data.js       # 地球大陆点阵（360 网格编码，约 9KB，由 Natural Earth 公有领域数据生成）
├── HANDOFF.md          # 交接记录：每一步环境操作、文件改动、决策与待办（换 AI 接手必读）
├── backups/            # 历史备份：original-v1、editorial-variant、tech-dark-v2、light-iris-v3、light-iris-v4
├── .nojekyll           # GitHub Pages 静态托管标记
└── assets/works/       # 预留作品图片目录
```

## 本地预览

```bash
python -m http.server 8000
# 浏览器打开 http://localhost:8000
```

## 个性化修改

1. **个人信息**：`index.html` 各 `.page` 区块（姓名、简介、方向、联系方式）。
2. **配色与视觉风格**：`styles.css` 的 `body[data-theme]` + `script.js` 的 `THEMES`（3D 同步配色）。
3. **模型**：`script.js` 的 `MODELS`（标签、每页旋转弧度 `turnRad`）与 `drawGeometry` / `drawEarth` / `drawNebula`。
4. **页数与顺序**：`script.js` 的 `PAGES`、`PITCH_KEYS`（每页模型俯仰姿态）与 `index.html` 的 `.page` 区块、底部分页按钮需保持一致。
5. **作品展示规则**：`script.js` 的 `loadRepos()`（过滤 fork、排序、`MAX_SHOWN_REPOS = 4`，矮屏手机 3 条；3D 节点上限 8）。
6. **地球点阵**：`earth-data.js`（生成方法见 `HANDOFF.md` 阶段 9；也可直接替换为其他大陆数据）。
7. 每做完一次改动，请在 `HANDOFF.md` 追加记录。

## 更新上线

```bash
git add .
git commit -m "update portfolio"
git push
```

推送后约 1 分钟，GitHub Pages 自动更新 https://tonystarkinchina.github.io/

## GitHub 运营建议

- `<用户名>.github.io`：个人主页门面（本仓库）。
- `<用户名>` 仓库的 `README.md`：GitHub 个人资料页自动展示的简介卡片。
- 每个代码项目独立仓库 + 完善 README / 截图 / Demo 链接，再由主页自动聚合展示。
