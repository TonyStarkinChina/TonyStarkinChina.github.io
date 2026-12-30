# TonyStarkinChina · Interactive 3D Code Universe

一个**可交互的三维动画个人主页**：右侧是一台「立体翻页装置」，转动三维模型（几何 / 地球 / 星云 / 螺旋 / 星环 / 太阳系）即可翻到下一页；每个页面是模型上的一个站点，一条渐变丝线把当前站点连到左侧文字。作品以代码项目为主。纯原生 HTML / CSS / JavaScript，零第三方依赖，托管在 GitHub Pages。

线上地址：https://tonystarkinchina.github.io/

## 交互特性（Deck v2）

- **入场序列**：加载后先只出现模型（居中放大 + 聚光光晕），随即开始旋转并减速，随后模型滑到右侧舞台，顶栏、底栏与当前页文字、连线依次出现；按任意键 / 点击 / 滚轮可跳过。
- **旋转翻页，取代滚轮长页**：共 5 页（首页 / 关于 / 代码作品 / 技术栈 / 联系），每页占满一屏。按住**向左拖动** → 模型跟着手指转动，内容随旋转进度向左滑出、下一页从右侧滑入；松手自动吸附。向右拖动回到上一页。
- **页面 = 模型的一部分**：每个模型上有 `01–05` 五个站点，随模型旋转；转到第 i 页时站点 i 正好停在模型左前方并被点亮。一条**绸带式渐变丝线**从该站点出发连到左侧文字块的边缘端口（移动端连到文字块正上方）：起点沿「模型中心 → 站点」的径向出射、终点从下方微微上扬切入，中段饱满两端收细，沿线有 3 个流动光点与轻微呼吸波动；拖动 / 翻页时丝线随速度被「带弯」再回弹，翻到两页交界处时文字、站点高亮与丝线一起淡出，落定后丝线重新生长。
- **替代操作**：滚轮 / 触控板；键盘 `←` `→` `↑` `↓` `空格` `PageUp/Down` `Home/End` 或数字 `1–5`；顶栏导航、底部分页、页内按钮。URL 同步 `#about` / `#works` / `#stack` / `#contact`。
- **六套可切换的三维模型**（底部「几何 / 地球 / 星云 / 螺旋 / 星环 / 太阳系」，选择本地记忆）：
  - **几何**：正二十面体 + 八面体嵌套线框 + 三道轨道环。
  - **地球**：2258 个大陆点阵（Natural Earth 1:110m 等面积采样）+ 经纬网 + 大气光晕，每翻一页转过 72° 经度。
  - **星云**：真三维粒子云——300 个旋臂云团 + 130 个弥漫云气 + 150 颗星点，逐点三维旋转、透视投影、按深度排序绘制，粒子带差速自转，俯仰与偏航都是真实的三维转动；站点钉在星系盘上。
  - **螺旋**：双螺旋珠链 + 8 根碱基对横档，站点沿一条链螺旋分布。
  - **星环**：渐变环面（28×10 网格），线框为渐变经纬网，实体为带光照的渐变曲面。
  - **太阳系**：发光太阳（实体为径向渐变球体 + 呼吸光晕，线框为经纬网格球）+ 五条各带倾角的行星轨道，每页 = 一颗行星（水星 / 金星 / 地球 / 火星 / 土星，地球带一颗绕转的卫星，土星有倾斜的环带），行星之间还有一条持续缓慢公转的小行星带；所有元素按深度排序绘制，远侧行星会被太阳挡住。
- **文字错峰入场**：每次翻到一页，标题、正文、按钮等直接子元素依次以「上移 + 去模糊」淡入（`.page.is-live`，0.68s，延迟 0.06s 递增）。
- **舞台层次**：模型背后有一圈随主题色与呼吸变化的光晕，下方有一片椭圆柔影，让模型「浮」在空间里。
- **代码作品自动同步**：前端读取 GitHub 公开 API（`TonyStarkinChina`），单页展示「1 张精选横卡 + 最多 3 行」，支持按语言筛选；API 不可用（或 7 秒超时）降级为内置占位项目。
- **三套浅色渐变主题**：虹彩（默认）/ 珍珠 / 钛金，3D 与连线配色随主题同步；线框 / 实体双模式（按 `V` 或点右上角 HUD）。
- **彩蛋**：连点模型 5 次或按 `E` 切换高对比模式。
- **URL 参数**：`?theme=pearl|titanium`、`?model=geometry|earth|nebula|helix|torus|solar`、`?mode=solid`、`?page=1..5`、`#about` 等。
- **响应式**：桌面右侧舞台 + 左侧文字；≤880px 上方舞台 + 下方文字，模型切换与分页收在底部；矮屏手机会压缩舞台并减少作品行数，筛选标签横向滑动。
- **可访问性**：`prefers-reduced-motion` 下跳过入场旋转、文字入场与丝线波动，直接显示内容；键盘焦点有 `:focus-visible` 描边。

## 目录结构

```text
.
├── index.html          # 5 个全屏页面 + 顶栏 / 底部分页 / 模型切换（文案精简，仅保留关键内容）
├── styles.css          # 设计令牌 + 三套浅色主题 + body.intro 入场显隐 + 视口高度自适应
├── script.js           # CONFIG / THEMES / MODELS / 入场时间轴 / 6 个模型引擎 / 站点与丝线 / Deck 控制器
├── earth-data.js       # 地球大陆点阵（网格编码，约 9KB，由 Natural Earth 公有领域数据生成）
├── HANDOFF.md          # 交接记录：每一步环境操作、文件改动、决策与待办（换 AI 接手必读）
├── backups/            # 历史备份：original-v1、editorial-variant、tech-dark-v2、light-iris-v3、v4、v5、v6、v7
└── assets/             # 预留作品图片目录
```

## 本地预览

```bash
python -m http.server 8000
# 浏览器打开 http://localhost:8000
```

## 个性化修改

1. **页面文案**：`index.html` 各 `.page` 区块（当前已精简，只留标题、作品、技术栈、链接与仓库数）。
2. **配色与视觉风格**：`styles.css` 的 `body[data-theme]` + `script.js` 的 `THEMES`（3D 同步配色）。
3. **模型**：`script.js` 的 `MODELS`（标签、每页旋转弧度 `turnRad`、入场旋转圈数 `introSpin`）与 `drawGeometry` / `drawEarth` / `drawNebula` / `drawHelix` / `drawTorus` / `drawSolar`；模型内写 `stationPts[i]` 即完成该模型的页面站点。新增模型时记得在 `index.html` 的 `.model-switch` 加一个 `data-model` 按钮。
   - 丝线外观：`drawConnector()`（控制点弯曲 `state.curveBow`、绸带宽度 `hw`、流动光点）。
   - 星云粒子：`buildNebula()`（`NEB_TILT` 倾角、`NEB_ST_R` 站点半径）。
   - 太阳系：`SOL_TILT / SOL_ORB / SOL_INC / SOL_PR`（黄道倾角、五条轨道半径、轨道倾角、行星半径）与 `SOL_BELT`（小行星带）、`SOL_WARM*`（太阳配色，高对比模式下自动转灰）。
4. **站点朝向**：`STATION_FOCUS`（激活站点在模型上的方位角，默认 -0.32，朝向左前方）。
5. **入场节奏**：`T_SPIN / T_GLIDE / T_UI / T_CONTENT / T_CONN / T_END` 毫秒常量，配合 `styles.css` 的 `body.intro` 规则。
6. **页数与顺序**：`script.js` 的 `PAGES`、`PITCH_KEYS` 与 `index.html` 的 `.page` 区块、底部分页按钮需保持一致。
7. **作品展示规则**：`script.js` 的 `loadRepos()`（过滤 fork、`MAX_SHOWN_REPOS = 4`，矮屏手机 3 条）。
8. **地球点阵**：`earth-data.js`（生成方法见 `HANDOFF.md` 阶段 9）。
9. 每做完一次改动，请在 `HANDOFF.md` 追加记录。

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
