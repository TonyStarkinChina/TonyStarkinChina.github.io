# 三维动画个人主页（骨架版）

一个纯静态、零外部依赖的三维动画个人主页，部署在 GitHub Pages 上。
当前为 **结构骨架**：个人信息、作品展示、联系方式均为占位内容，等待按参考样例替换视觉与文案。

## 目录结构

```text
.
├── index.html          # 页面结构：个人信息 / 作品展示 / 联系
├── styles.css          # 全部样式（颜色等集中在 :root，便于换肤）
├── script.js           # 3D 线框背景 + 作品分类筛选
├── assets/
│   └── works/          # 放作品封面图、GIF 或视频
└── .nojekyll           # 让 GitHub Pages 直接托管静态文件
```

## 本地预览

直接用浏览器打开 `index.html`，或在项目目录执行：

```bash
python -m http.server 8000
# 打开 http://localhost:8000
```

## 替换成自己的内容

1. **个人信息**：编辑 `index.html` 中 `#about` 区块的姓名、简介、城市、工具、合作状态。
2. **头像**：把图片放入 `assets/`，替换 `.avatar-placeholder` 为 `<img src="assets/avatar.jpg" alt="头像">`。
3. **作品**：把渲染图 / GIF / 视频放入 `assets/works/`，修改每个 `.work-card` 的封面、名称、简介、分类与年份；分类值对应 `data-filter`（`character` / `scene` / `fx`）。
4. **联系方式**：替换 `#contact` 中的邮箱与作品平台链接（Bilibili、站酷、ArtStation 等）。
5. **整体风格**：后续拿到参考样例后，主要改 `styles.css` 的 `:root` 变量与 hero / 卡片布局即可。

## 更新上线

```bash
git add .
git commit -m "update portfolio"
git push
```

推送后约 1–2 分钟，GitHub Pages 会自动更新 `https://<用户名>.github.io/`。

## GitHub 运营建议

- 个人主页仓库：`<用户名>.github.io`（本仓库），作为长期门面。
- 个人简介仓库：新建 `<用户名>` 仓库，放一个 `README.md`，GitHub 个人主页会自动展示（可作为简介与作品导航）。
- 作品仓库：每个完整项目单独建仓库，附渲染图、制作花絮与工程说明，再把这些链接回链到个人主页。
- 固定更新节奏：每月至少更新 1 个作品或制作笔记，保持 Commit 活跃度。
