/* =========================================================================
   TonyStarkinChina · Interactive 3D Code Universe — Deck Edition
   纯原生 JS，无第三方依赖；可直接在 GitHub Pages 运行。
   交互核心：拖动 / 滚轮 / 方向键旋转右侧 3D 模型（几何 / 地球 / 星云），
             转动角度与页面进度绑定，转到下一页。
   模块：CONFIG → STATE/BOOT → THEME/MODEL → GITHUB DATA → 3D ENGINE → DECK CONTROLLER
   ========================================================================= */
(function () {
  "use strict";

  // ---------- CONFIG（接手 AI 改这里即可） ----------
  const GITHUB_USER = "TonyStarkinChina";
  const TECH_STACK = [
    "JavaScript", "TypeScript", "Python", "Node.js", "HTML / CSS",
    "Three.js", "React", "Git", "SQL", "Docker", "C / C++", "Linux"
  ];
  // 三套浅色渐变的 3D 配色（与 styles.css 的 body[data-theme] 一致）
  const THEMES = {
    pearl: {
      core: [79, 106, 235], alt: [168, 85, 247],
      accent: [217, 70, 168], overdrive: [29, 29, 31]
    },
    iris: {
      core: [14, 165, 233], alt: [99, 102, 241],
      accent: [236, 72, 153], overdrive: [22, 35, 54]
    },
    titanium: {
      core: [158, 126, 86], alt: [122, 140, 166],
      accent: [196, 160, 116], overdrive: [38, 35, 32]
    }
  };
  // 三套可切换的三维模型；turnRad = 翻过一页时模型额外转过的弧度
  const MODELS = {
    geometry: { label: "几何", turnRad: 1.75 },
    earth: { label: "地球", turnRad: 1.15 },
    nebula: { label: "星云", turnRad: 1.50 }
  };
  // 翻页结构：5 页；PITCH_KEYS 为每页模型的俯仰姿态（弧度）
  const PAGES = ["hero", "about", "works", "stack", "contact"];
  const TOTAL_PAGES = PAGES.length;
  const TURN_SEGMENTS = TOTAL_PAGES - 1;
  const PITCH_KEYS = [-0.20, 0.10, -0.06, 0.16, -0.18];
  const FOCAL = 5.2;

  const FALLBACK_REPOS = [
    { name: "StarkIndustry", description: "代表代码项目占位：请替换为你想展示的项目简介", language: "JavaScript", stargazers_count: 0, html_url: "https://github.com/TonyStarkinChina", fork: false },
    { name: "project-alpha", description: "代码作品占位 02：一句话说明项目做了什么、解决什么问题", language: "Python", stargazers_count: 0, html_url: "https://github.com/TonyStarkinChina", fork: false },
    { name: "project-beta", description: "代码作品占位 03：一句话说明项目做了什么、解决什么问题", language: "TypeScript", stargazers_count: 0, html_url: "https://github.com/TonyStarkinChina", fork: false },
    { name: "project-gamma", description: "代码作品占位 04：一句话说明项目做了什么、解决什么问题", language: "C++", stargazers_count: 0, html_url: "https://github.com/TonyStarkinChina", fork: false }
  ];
  const LANG_COLORS = {
    JavaScript: "#f1e05a", TypeScript: "#3178c6", Python: "#3572A5",
    "C++": "#f34b7d", C: "#555555", Java: "#b07219", Go: "#00ADD8",
    Rust: "#dea584", HTML: "#e34c26", CSS: "#563d7c", Shell: "#89e051",
    Vue: "#41b883", PHP: "#4F5D95", Jupyter: "#DA5B0B", Other: "#8e9bb6"
  };

  const body = document.body;
  const urlParams = new URLSearchParams(window.location.search);

  // ---------- 小工具 ----------
  function esc(str) {
    return String(str || "").replace(/[&<>"']/g, (c) => ({
      "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"
    }[c]));
  }
  function clamp(v, a, b) { return Math.max(a, Math.min(b, v)); }
  function clampPage(v) { return clamp(v, 0, TOTAL_PAGES - 1); }
  function mixRgb(a, b, t) {
    return [
      Math.round(a[0] + (b[0] - a[0]) * t),
      Math.round(a[1] + (b[1] - a[1]) * t),
      Math.round(a[2] + (b[2] - a[2]) * t)
    ];
  }
  function rgba(c, a) {
    return "rgba(" + c[0] + "," + c[1] + "," + c[2] + "," + (Math.round(a * 1000) / 1000) + ")";
  }
  function palette() {
    return THEMES[body.dataset.theme || "iris"] || THEMES.iris;
  }

  // ---------- 运行状态 ----------
  const state = {
    // 翻页
    target: 0,          // 目标页（翻页位置，可为小数：滚轮 / 拖动）
    turn: 0,            // 平滑后的连续页位置
    uiPage: -1,         // 当前同步到 UI 的页
    dragging: false,
    dragStartTurn: 0,
    downX: 0, downY: 0, lastX: 0, lastY: 0,
    moved: 0, lastMoveAt: 0, turnVel: 0,
    pitchStart: 0,
    interacted: false,
    // 朝向
    px: 0, py: 0,        // 指针归一化视差
    pitchUser: 0, pitchUserTarget: 0,
    // 引擎
    t: 0,
    hovered: -1,
    overdrive: false,
    solid: false,
    coreClicks: 0, lastCoreClick: 0,
    visible: true,
    model: "geometry",
    modelBorn: 0,
    center: { x: 0, y: 0 },
    stageScale: 160
  };

  // ---------- BOOT ----------
  const boot = document.getElementById("boot");
  const bootFill = document.getElementById("boot-bar-fill");
  const bootSkip = document.getElementById("boot-skip");
  let bootFinished = false;
  function finishBoot() {
    if (bootFinished) return;
    bootFinished = true;
    boot.classList.add("done");
    setTimeout(() => { boot.style.display = "none"; }, 320);
  }
  if (sessionStorage.getItem("tsc_boot_seen") === "1") {
    finishBoot();
  } else {
    let p = 0;
    const timer = setInterval(() => {
      p = Math.min(100, p + 14 + Math.random() * 16);
      bootFill.style.width = p + "%";
      if (p >= 100) {
        clearInterval(timer);
        sessionStorage.setItem("tsc_boot_seen", "1");
        setTimeout(finishBoot, 120);
      }
    }, 70);
    bootSkip.addEventListener("click", () => {
      sessionStorage.setItem("tsc_boot_seen", "1");
      finishBoot();
    });
    setTimeout(finishBoot, 1500); // 兜底：绝不长时间挡住内容
  }

  // ---------- 主题（珍珠 / 虹彩 / 钛金） ----------
  const themeBtns = Array.from(document.querySelectorAll(".theme-btn"));
  function applyTheme(name) {
    const key = THEMES[name] ? name : "iris";
    body.dataset.theme = key;
    themeBtns.forEach((b) => b.classList.toggle("active", b.dataset.theme === key));
    try { localStorage.setItem("tsc_theme", key); } catch (_) {}
  }
  themeBtns.forEach((btn) => btn.addEventListener("click", () => applyTheme(btn.dataset.theme)));
  const savedTheme = (() => { try { return localStorage.getItem("tsc_theme"); } catch (_) { return null; } })();
  applyTheme(urlParams.get("theme") || savedTheme);

  // ---------- 模型切换（几何 / 地球 / 星云）与渲染模式 ----------
  const modelBtns = Array.from(document.querySelectorAll(".model-switch .seg-btn"));
  const statModel = document.getElementById("stat-model");
  function setModel(name) {
    const key = MODELS[name] ? name : "geometry";
    state.model = key;
    state.modelBorn = performance.now();
    state.hovered = -1;
    body.dataset.model = key;
    modelBtns.forEach((b) => {
      const on = b.dataset.model === key;
      b.classList.toggle("active", on);
      b.setAttribute("aria-pressed", on ? "true" : "false");
    });
    if (statModel) statModel.textContent = MODELS[key].label;
    try { localStorage.setItem("tsc_model", key); } catch (_) {}
  }
  modelBtns.forEach((btn) => btn.addEventListener("click", () => {
    if (state.model === btn.dataset.model) return;
    setModel(btn.dataset.model);
    markInteracted();
  }));

  const hudModeBtn = document.getElementById("mode-toggle");
  const hudMode = document.getElementById("hud-mode");
  const hudFps = document.getElementById("hud-fps");
  const hudCoords = document.getElementById("hud-coords");
  function toggleRenderMode() {
    state.solid = !state.solid;
    hudMode.textContent = state.solid ? "SOLID" : "WIREFRAME";
    showToast(state.solid ? "// 实体渲染 · 按 V 回到线框" : "// 线框渲染 · 按 V 切到实体");
  }
  if (hudModeBtn) hudModeBtn.addEventListener("click", toggleRenderMode);
  if (urlParams.get("mode") === "solid") {
    state.solid = true;
    hudMode.textContent = "SOLID";
  }
  const savedModel = (() => { try { return localStorage.getItem("tsc_model"); } catch (_) { return null; } })();
  setModel(urlParams.get("model") || savedModel || "geometry");

  // ---------- 基础 UI ----------
  const yearEl = document.getElementById("year");
  if (yearEl) yearEl.textContent = String(new Date().getFullYear());

  const stackCloud = document.getElementById("stack-cloud");
  TECH_STACK.forEach((t) => {
    const el = document.createElement("span");
    el.className = "stack-item";
    el.textContent = t;
    stackCloud.appendChild(el);
  });

  let toastTimer = null;
  function showToast(text) {
    const t = document.getElementById("toast");
    t.textContent = text;
    t.hidden = false;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => { t.hidden = true; }, 2400);
  }

  // ---------- GITHUB 数据加载 ----------
  let projects = [];
  const worksGrid = document.getElementById("works-grid");
  const filtersEl = document.getElementById("filters");
  const sourceBadge = document.getElementById("repo-source");
  const statRepos = document.getElementById("stat-repos");
  const statStatus = document.getElementById("stat-status");
  const MAX_SHOWN_REPOS = 4; // 1 张精选卡 + 最多 3 行，保证单页排版不溢出
  function maxShownRepos() { return isMobile() && H < 760 ? 3 : MAX_SHOWN_REPOS; }

  function renderFilters(repos) {
    const langs = Array.from(new Set(repos.map((r) => r.language || "Other"))).slice(0, 7);
    filtersEl.querySelectorAll(".filter").forEach((b) => b.remove());
    const items = [{ key: "all", label: "全部" }].concat(langs.map((l) => ({ key: l, label: l })));
    items.forEach((it) => {
      const b = document.createElement("button");
      b.className = "filter" + (it.key === "all" ? " active" : "");
      b.dataset.lang = it.key;
      b.type = "button";
      b.textContent = it.label;
      filtersEl.appendChild(b);
    });
    filtersEl.querySelectorAll(".filter").forEach((btn) => {
      btn.addEventListener("click", () => {
        filtersEl.querySelectorAll(".filter").forEach((x) => x.classList.toggle("active", x === btn));
        const key = btn.dataset.lang;
        let visible = 0;
        worksGrid.querySelectorAll(".work-item").forEach((card) => {
          const show = key === "all" || card.dataset.lang === key;
          card.classList.toggle("hidden", !show);
          if (show) visible++;
        });
        const empty = document.getElementById("empty-state");
        if (empty) empty.hidden = visible > 0;
      });
    });
  }

  function renderCards(repos) {
    worksGrid.innerHTML = "";
    repos.forEach((r, i) => {
      const lang = r.language || "Other";
      const desc = r.description || "在 GitHub 仓库中补充说明";
      const stars = r.stargazers_count || 0;
      const item = document.createElement("article");
      item.dataset.lang = lang;
      if (i === 0) {
        item.className = "work-item work-feature";
        item.innerHTML =
          '<div class="work-feature-main">' +
            '<div class="work-feature-top"><span class="work-index">01</span><span>精选仓库</span></div>' +
            '<h3>' + esc(r.name) + '</h3>' +
            '<p>' + esc(desc) + '</p>' +
          '</div>' +
          '<div class="work-feature-side">' +
            '<span class="work-meta">' + esc(lang) + ' · ' + stars + ' stars</span>' +
            '<a class="btn btn-ghost" href="' + esc(r.html_url) + '" target="_blank" rel="noopener">查看源码 ↗</a>' +
          '</div>';
      } else {
        item.className = "work-item work-row";
        item.innerHTML =
          '<a class="work-row-link" style="display:contents" href="' + esc(r.html_url) + '" target="_blank" rel="noopener">' +
            '<span class="work-index">' + String(i + 1).padStart(2, "0") + '</span>' +
            '<span class="work-row-main"><strong class="work-row-title">' + esc(r.name) + '</strong>' +
              '<span class="work-row-desc">' + esc(desc) + '</span></span>' +
            '<span class="work-row-lang">' + esc(lang) + '</span>' +
            '<span class="work-row-stars">' + stars + ' ★</span>' +
            '<span class="work-row-arrow">↗</span>' +
          '</a>';
      }
      worksGrid.appendChild(item);
    });
    const empty = document.createElement("p");
    empty.id = "empty-state";
    empty.className = "loading-line";
    empty.textContent = "暂无该语言的项目";
    empty.hidden = true;
    worksGrid.appendChild(empty);
  }

  async function loadRepos() {
    let repos = null, total = 0;
    try {
      const res = await fetch("https://api.github.com/users/" + GITHUB_USER + "/repos?sort=updated&per_page=30&type=owner", {
        headers: { Accept: "application/vnd.github+json" }
      });
      if (res.ok) {
        const data = await res.json();
        let list = data.filter((r) => !r.fork && !r.archived);
        if (!list.length) list = data.slice();
        total = list.length;
        repos = list.slice(0, maxShownRepos());
        sourceBadge.textContent = "LIVE · GITHUB API";
        statStatus.textContent = "LIVE";
      }
    } catch (err) {
      console.warn("GitHub API 不可用，使用内置占位项目：", err);
    }
    if (!repos || !repos.length) {
      repos = FALLBACK_REPOS;
      total = repos.length;
      sourceBadge.textContent = "OFFLINE · 占位项目";
      sourceBadge.classList.add("fallback");
      statStatus.textContent = "LOCAL";
    }
    projects = repos;
    if (statRepos) statRepos.textContent = String(total);
    renderFilters(repos);
    renderCards(repos);
    return repos;
  }

  // ---------- 3D ENGINE（Canvas 2D 真三维投影，无 WebGL / 库依赖） ----------
  const canvas = document.getElementById("scene");
  const ctx = canvas.getContext("2d");
  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const tip = document.getElementById("node-tip");
  const hint = document.getElementById("hint");
  const headerEl = document.querySelector(".site-header");
  const pageEls = Array.from(document.querySelectorAll(".deck-pages .page"));
  const navLinks = Array.from(document.querySelectorAll(".nav-link"));
  const pagerItems = Array.from(document.querySelectorAll(".pager-item"));
  const pageNumEl = document.getElementById("page-num");

  let W = 0, H = 0, DPR = 1;
  function resize() {
    DPR = Math.min(window.devicePixelRatio || 1, 2);
    W = window.innerWidth;
    H = window.innerHeight;
    canvas.width = Math.round(W * DPR);
    canvas.height = Math.round(H * DPR);
    ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
  }
  resize();
  window.addEventListener("resize", resize);
  const isMobile = () => W < 880;

  // 正二十面体几何（代码核心）
  const PHI = (1 + Math.sqrt(5)) / 2;
  const RAW = [
    [-1, PHI, 0], [1, PHI, 0], [-1, -PHI, 0], [1, -PHI, 0],
    [0, -1, PHI], [0, 1, PHI], [0, -1, -PHI], [0, 1, -PHI],
    [PHI, 0, -1], [PHI, 0, 1], [-PHI, 0, -1], [-PHI, 0, 1]
  ];
  const NORM = Math.hypot(1, PHI);
  const ICO_V = RAW.map(([x, y, z]) => [x / NORM, y / NORM, z / NORM]);
  const ICO_E = [];
  for (let i = 0; i < ICO_V.length; i++) {
    for (let j = i + 1; j < ICO_V.length; j++) {
      const d = Math.hypot(ICO_V[i][0] - ICO_V[j][0], ICO_V[i][1] - ICO_V[j][1], ICO_V[i][2] - ICO_V[j][2]);
      if (d < 1.15) ICO_E.push([i, j]);
    }
  }
  const ICO_F = [
    [0,11,5],[0,5,1],[0,1,7],[0,7,10],[0,10,11],
    [1,5,9],[5,11,4],[11,10,2],[10,7,6],[7,1,8],
    [3,9,4],[3,4,2],[3,2,6],[3,6,8],[3,8,9],
    [4,9,5],[2,4,11],[6,2,10],[8,6,7],[9,8,1]
  ];
  const OCT_V = [[1,0,0],[-1,0,0],[0,1,0],[0,-1,0],[0,0,1],[0,0,-1]];
  const OCT_E = [[0,2],[2,1],[1,3],[3,0],[0,4],[4,2],[2,5],[5,0],[1,4],[4,3],[3,5],[5,1]];
  const CUBE_V = [
    [-1,-1,-1],[1,-1,-1],[1,1,-1],[-1,1,-1],
    [-1,-1,1],[1,-1,1],[1,1,1],[-1,1,1]
  ];
  const CUBE_E = [[0,1],[1,2],[2,3],[3,0],[4,5],[5,6],[6,7],[7,4],[0,4],[1,5],[2,6],[3,7]];

  // 背景微粒
  let stars = [];
  function buildStars() {
    const n = isMobile() ? 26 : 64;
    stars = Array.from({ length: n }, () => ({
      x: Math.random() * W, y: Math.random() * H,
      r: Math.random() * 1.3 + 0.35, a: Math.random() * 0.5 + 0.12,
      s: Math.random() * 0.3 + 0.08
    }));
  }
  buildStars();
  window.addEventListener("resize", buildStars);

  // 地球：解码 earth-data.js 中的大陆点阵（Natural Earth 1:110m 等面积采样）
  const earthDots = [];
  (function decodeEarth() {
    const s = window.EARTH_DOTS || "", meta = window.EARTH_GRID;
    if (!s || !meta) return;
    for (let i = 0; i + 4 <= s.length; i += 4) {
      const ia = parseInt(s.slice(i, i + 2), 36);
      const q = parseInt(s.slice(i + 2, i + 4), 36);
      if (isNaN(ia) || isNaN(q)) continue;
      const lat = (meta.lat0 + ia * meta.step) * Math.PI / 180;
      const lon = (-180 + (q / 1296) * 360) * Math.PI / 180;
      const cl = Math.cos(lat);
      earthDots.push([cl * Math.sin(lon), Math.sin(lat), cl * Math.cos(lon)]);
    }
  })();

  // 地球经纬线（每 20°）
  const graticule = [];
  (function buildGraticule() {
    for (let lat = -60; lat <= 60; lat += 20) {
      const phi = lat * Math.PI / 180, arr = [];
      for (let lon = -180; lon <= 180; lon += 4) {
        const la = lon * Math.PI / 180, cl = Math.cos(phi);
        arr.push([cl * Math.sin(la), Math.sin(phi), cl * Math.cos(la)]);
      }
      graticule.push(arr);
    }
    for (let lon = -180; lon < 180; lon += 20) {
      const la = lon * Math.PI / 180, arr = [];
      for (let lat = -80; lat <= 80; lat += 4) {
        const phi = lat * Math.PI / 180, cl = Math.cos(phi);
        arr.push([cl * Math.sin(la), Math.sin(phi), cl * Math.cos(la)]);
      }
      graticule.push(arr);
    }
  })();

  // 星云粒子（三条旋臂 + 弥漫云气 + 星点），固定种子保证每次形状一致
  const nebulaParts = [];
  (function buildNebula() {
    let seed = 20261230;
    function rnd() { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; }
    for (let i = 0; i < 420; i++) {
      const isArm = i < 280;
      let r, ang, y, arm = -1;
      if (isArm) {
        arm = i % 3;
        r = 0.12 + Math.pow(rnd(), 0.9) * 0.84;
        ang = arm * (Math.PI * 2 / 3) + r * 2.9 + (rnd() - 0.5) * (0.52 - r * 0.2);
        y = (rnd() - 0.5) * (0.06 + r * 0.08);
      } else {
        r = 0.16 + rnd() * 0.78;
        ang = rnd() * Math.PI * 2;
        y = (rnd() - 0.5) * 0.40 * (0.3 + r);
      }
      nebulaParts.push({
        star: false, arm: arm,
        x: Math.cos(ang) * r, y: y, z: Math.sin(ang) * r,
        r: r,
        size: (isArm ? 0.105 : 0.22) * (0.55 + rnd() * 0.85) + r * 0.04,
        t: rnd(),
        a: (isArm ? 0.72 : 0.28) * (0.45 + rnd() * 0.55),
        spin: 0.55 + rnd() * 0.55
      });
    }
    for (let i = 0; i < 160; i++) {
      const r = 0.08 + Math.pow(rnd(), 0.7) * 1.02, ang = rnd() * Math.PI * 2;
      nebulaParts.push({
        star: true, arm: -1,
        x: Math.cos(ang) * r, y: (rnd() - 0.5) * 0.26, z: Math.sin(ang) * r,
        r: r, size: 0.008 + rnd() * 0.011, t: rnd(),
        a: 0.4 + rnd() * 0.5, spin: 1
      });
    }
  })();

  // 星云整张纹理预烘焙（云团叠色 + 旋臂丝线 + 星点），运行时只做一次旋转 / 压缩绘制
  const NEB_HALF = 1.55; // 纹理覆盖舞台中心 ±1.55R
  const NEB_TEX = 512;
  const nebTexCache = new Map();

  // 柔光贴图缓存（按颜色缓存，避免每帧创建渐变）
  const spriteCache = new Map();
  function glowSprite(rgb) {
    const key = rgb[0] + "," + rgb[1] + "," + rgb[2];
    let c = spriteCache.get(key);
    if (c) return c;
    c = document.createElement("canvas");
    c.width = c.height = 96;
    const g = c.getContext("2d");
    const grd = g.createRadialGradient(48, 48, 0, 48, 48, 48);
    grd.addColorStop(0, rgba(rgb, 0.85));
    grd.addColorStop(0.34, rgba(rgb, 0.4));
    grd.addColorStop(1, rgba(rgb, 0));
    g.fillStyle = grd;
    g.fillRect(0, 0, 96, 96);
    spriteCache.set(key, c);
    return c;
  }

  // 投影与旋转
  function rotate(p, ax, ay) {
    let x = p[0], y = p[1], z = p[2];
    let c = Math.cos(ax), s = Math.sin(ax);
    const y1 = y * c - z * s, z1 = y * s + z * c;
    c = Math.cos(ay); s = Math.sin(ay);
    return [x * c + z1 * s, y1, -x * s + z1 * c];
  }
  function project(p, cx, cy, scale, focal) {
    const z = p[2];
    const k = focal / (focal - z);
    return [cx + p[0] * scale * k, cy + p[1] * scale * k, z];
  }

  // 双色渐变线框（几何模型）
  function drawWire(verts, edges, cx, cy, scale, rgb, alphaMul, lineW, rgb2) {
    const pts = verts.map((v) => project(v, cx, cy, scale, FOCAL));
    const ys = pts.map((p) => p[1]);
    const minY = Math.min.apply(null, ys), maxY = Math.max.apply(null, ys);
    const span = Math.max(1, maxY - minY);
    edges.forEach(([i, j]) => {
      const a = pts[i], b = pts[j];
      const depth = ((a[2] + b[2]) / 2 + 2) / 4;
      const alpha = Math.max(0.10, Math.min(0.92, (0.18 + depth * 0.62) * alphaMul));
      const t = rgb2 ? clamp(((a[1] + b[1]) / 2 - minY) / span, 0, 1) : 0;
      const col = rgb2 ? mixRgb(rgb, rgb2, t) : rgb;
      ctx.strokeStyle = rgba(col, alpha);
      ctx.lineWidth = lineW * (0.75 + depth * 0.6);
      ctx.beginPath();
      ctx.moveTo(a[0], a[1]);
      ctx.lineTo(b[0], b[1]);
      ctx.stroke();
    });
    return pts;
  }

  // 舞台几何：桌面端在右侧 73.5%，移动端在上方
  function getStage() {
    const headerH = headerEl ? headerEl.offsetHeight : 56;
    const deckH = H - headerH;
    if (isMobile()) {
      const short = H < 760;
      return {
        x: W * 0.5,
        y: headerH + deckH * (short ? 0.145 : 0.175),
        scale: Math.min(W * (short ? 0.17 : 0.185), deckH * 0.10)
      };
    }
    return {
      x: W * 0.735,
      y: headerH + deckH * 0.46,
      scale: Math.min(W * 0.132, deckH * 0.205)
    };
  }

  // 旋转进度环：4 段弧线分别对应 4 次翻页，随拖动实时填充
  function drawGauge(cx, cy, R, turn, cMain, cAlt, cThird) {
    const gap = 0.20;
    const span = (Math.PI * 2 - gap * TURN_SEGMENTS) / TURN_SEGMENTS;
    const start = -Math.PI / 2 + gap / 2;
    const grad = ctx.createLinearGradient(cx - R, cy - R, cx + R, cy + R);
    grad.addColorStop(0, rgba(cMain, 0.95));
    grad.addColorStop(0.5, rgba(cAlt, 0.95));
    grad.addColorStop(1, rgba(cThird, 0.95));
    ctx.lineCap = "round";
    for (let i = 0; i < TURN_SEGMENTS; i++) {
      const a0 = start + i * (span + gap);
      ctx.strokeStyle = rgba(cMain, 0.13);
      ctx.lineWidth = 2;
      ctx.beginPath(); ctx.arc(cx, cy, R, a0, a0 + span); ctx.stroke();
      const p = clamp(turn - i, 0, 1);
      if (p > 0.004) {
        ctx.strokeStyle = grad;
        ctx.lineWidth = 2.6;
        ctx.beginPath(); ctx.arc(cx, cy, R, a0, a0 + span * p); ctx.stroke();
      }
    }
    ctx.lineCap = "butt";
  }

  let nodeScreen = [];

  // ---------- 模型 1：几何（二十面体核心 + 轨道作品节点） ----------
  function drawGeometry(cx, cy, S, ax, ay, cMain, cAlt, cThird, solid) {
    // 轨道环
    for (let r = 0; r < 3; r++) {
      const ringR = 1.40 + r * 0.25;
      const tilt = 0.45 + r * 0.5;
      const pts = [];
      for (let a = 0; a <= 72; a++) {
        const th = (a / 72) * Math.PI * 2;
        let p = [Math.cos(th) * ringR, 0, Math.sin(th) * ringR];
        p = rotate(p, tilt + state.t * (r % 2 ? 0.15 : -0.1), ay * 0.55);
        pts.push(project(p, cx, cy, S, FOCAL));
      }
      const c = r === 1 ? cAlt : cMain;
      ctx.strokeStyle = rgba(c, 0.20);
      ctx.lineWidth = 1;
      ctx.beginPath();
      pts.forEach((p, i) => i ? ctx.lineTo(p[0], p[1]) : ctx.moveTo(p[0], p[1]));
      ctx.stroke();
      if (r === 0) {
        ctx.strokeStyle = rgba(c, 0.40);
        for (let a = 0; a < 72; a += 6) {
          const p1 = pts[a], p2 = pts[a + 1];
          const dx = p2[0] - p1[0], dy = p2[1] - p1[1];
          const len = Math.hypot(dx, dy) || 1;
          const nx = -dy / len, ny = dx / len;
          ctx.beginPath();
          ctx.moveTo(p1[0] - nx * 4, p1[1] - ny * 4);
          ctx.lineTo(p1[0] + nx * 4, p1[1] + ny * 4);
          ctx.stroke();
        }
      }
    }

    // 代码核心：外层二十面体 + 内层八面体
    const outer = ICO_V.map((v) => rotate(v, ax, ay));
    const inner = OCT_V.map((v) => rotate(v, -ax * 1.4, -ay * 0.8));

    if (solid) {
      const faces = ICO_F.map((f) => {
        const a = outer[f[0]], b = outer[f[1]], c = outer[f[2]];
        const u = [b[0] - a[0], b[1] - a[1], b[2] - a[2]];
        const v = [c[0] - a[0], c[1] - a[1], c[2] - a[2]];
        const n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
        const nl = Math.hypot(n[0], n[1], n[2]) || 1;
        return {
          pts: f.map((i) => project(outer[i], cx, cy, S, FOCAL)),
          z: (a[2] + b[2] + c[2]) / 3,
          yNorm: (a[1] + b[1] + c[1]) / 6 + 0.5,
          light: Math.max(0, (n[0] * -0.4 + n[1] * 0.55 + n[2] * 0.72) / nl)
        };
      }).sort((a, b) => a.z - b.z);
      faces.forEach((f) => {
        const base = mixRgb(cMain, cAlt, clamp(f.yNorm, 0, 1));
        const col = mixRgb([255, 255, 255], base, 0.14 + f.light * 0.42);
        ctx.fillStyle = rgba(col, 0.92);
        ctx.beginPath();
        ctx.moveTo(f.pts[0][0], f.pts[0][1]);
        ctx.lineTo(f.pts[1][0], f.pts[1][1]);
        ctx.lineTo(f.pts[2][0], f.pts[2][1]);
        ctx.closePath();
        ctx.fill();
      });
    }

    drawWire(outer, ICO_E, cx, cy, S, cMain, solid ? 1.05 : 1.0, 1.35, cAlt);
    drawWire(inner, OCT_E, cx, cy, S * 0.52, cThird, 0.72, 1.1, cMain);

    // 作品节点（最多 8 个，沿轨道分布）
    nodeScreen = [];
    const count = Math.min(projects.length, 8);
    const hover = !state.dragging && state.model === "geometry";
    const mx = state.px * (W / 2) + W / 2;
    const my = state.py * (H / 2) + H / 2;
    for (let i = 0; i < count; i++) {
      const th = (i / count) * Math.PI * 2 + state.t * 0.55;
      const orbitR = 1.72 + (i % 2) * 0.20;
      let p = [Math.cos(th) * orbitR, Math.sin(th * 2) * 0.32, Math.sin(th) * orbitR];
      p = rotate(p, 0.32 + ax * 0.5, ay * 0.6);
      const size = 0.10 + (i % 3) * 0.016;
      const cube = CUBE_V.map((v) => rotate([v[0] * size + p[0], v[1] * size + p[1], v[2] * size + p[2]], ax, ay + i));
      const rgb = mixRgb(cMain, cThird, i / Math.max(1, count - 1));
      const depth = clamp((p[2] + 3) / 6, 0.25, 1);
      drawWire(cube, CUBE_E, cx, cy, S, rgb, 0.45 + depth * 0.55, 1.3);
      const sp = project(p, cx, cy, S, FOCAL);
      nodeScreen.push({ x: sp[0], y: sp[1], r: 18, index: i, depth: depth });
      ctx.fillStyle = rgba(rgb, 0.55 + depth * 0.45);
      ctx.beginPath(); ctx.arc(sp[0], sp[1], 2.6 + depth * 2.2, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = "rgba(255,255,255,0.95)";
      ctx.beginPath(); ctx.arc(sp[0], sp[1], 1.1 + depth * 0.8, 0, Math.PI * 2); ctx.fill();
    }
    let hovered = -1;
    if (hover) {
      nodeScreen.sort((a, b) => b.depth - a.depth);
      for (const n of nodeScreen) {
        if (Math.hypot(mx - n.x, my - n.y) < n.r) { hovered = n.index; break; }
      }
    }
    state.hovered = hovered;
  }

  // ---------- 模型 2：地球（大陆点阵 + 经纬网 + 大气光晕） ----------
  function drawEarth(cx, cy, R, ax, ay, cMain, cAlt, cThird, solid) {
    const aX = ax + 0.32;   // 地轴倾角
    const aY = ay;
    const cosX = Math.cos(aX), sinX = Math.sin(aX);
    const cosY = Math.cos(aY), sinY = Math.sin(aY);

    // 大气光晕
    const halo = ctx.createRadialGradient(cx, cy, R * 0.9, cx, cy, R * 1.22);
    halo.addColorStop(0, rgba(mixRgb(cMain, [255, 255, 255], 0.2), solid ? 0.34 : 0.16));
    halo.addColorStop(1, rgba(cMain, 0));
    ctx.fillStyle = halo;
    ctx.beginPath(); ctx.arc(cx, cy, R * 1.22, 0, Math.PI * 2); ctx.fill();

    if (solid) {
      // 海洋球体（左上来光）
      const g = ctx.createRadialGradient(cx - R * 0.36, cy - R * 0.4, R * 0.08, cx, cy, R * 1.04);
      g.addColorStop(0, rgba(mixRgb([255, 255, 255], cMain, 0.10), 0.98));
      g.addColorStop(0.45, rgba(mixRgb([255, 255, 255], cMain, 0.30), 0.98));
      g.addColorStop(0.8, rgba(mixRgb([255, 255, 255], cAlt, 0.46), 0.98));
      g.addColorStop(1, rgba(mixRgb([255, 255, 255], cAlt, 0.68), 0.98));
      ctx.fillStyle = g;
      ctx.beginPath(); ctx.arc(cx, cy, R, 0, Math.PI * 2); ctx.fill();
    } else {
      // 线框：极淡球底 + 经纬线
      const g = ctx.createRadialGradient(cx - R * 0.3, cy - R * 0.35, R * 0.1, cx, cy, R);
      g.addColorStop(0, "rgba(255,255,255,0.5)");
      g.addColorStop(1, rgba(cMain, 0.05));
      ctx.fillStyle = g;
      ctx.beginPath(); ctx.arc(cx, cy, R, 0, Math.PI * 2); ctx.fill();
    }

    // 经纬线（仅绘制正面半球）
    ctx.lineWidth = 1;
    for (let idx = 0; idx < graticule.length; idx++) {
      const line = graticule[idx];
      ctx.strokeStyle = rgba(idx % 2 === 0 ? cMain : cAlt, solid ? 0.15 : 0.28);
      ctx.beginPath();
      let pen = false;
      for (let k = 0; k < line.length; k++) {
        const p = rotate(line[k], aX, aY);
        if (p[2] > 0.015) {
          const sx = cx + p[0] * R, sy = cy - p[1] * R;
          if (pen) ctx.lineTo(sx, sy); else { ctx.moveTo(sx, sy); pen = true; }
        } else pen = false;
      }
      ctx.stroke();
    }

    // 大陆点阵
    const dotBase = R * 0.0105, dotGrow = R * 0.0080;
    for (let i = 0; i < earthDots.length; i++) {
      const d = earthDots[i];
      const y1 = d[1] * cosX - d[2] * sinX;
      const z1 = d[1] * sinX + d[2] * cosX;
      const x2 = d[0] * cosY + z1 * sinY;
      const z2 = -d[0] * sinY + z1 * cosY;
      if (z2 <= 0.03) continue;
      const sx = cx + x2 * R;
      const sy = cy - y1 * R;
      const t = clamp((x2 + 1) / 2, 0, 1);
      const col = t < 0.55 ? mixRgb(cMain, cAlt, t / 0.55) : mixRgb(cAlt, cThird, (t - 0.55) / 0.45);
      ctx.fillStyle = rgba(col, (solid ? 0.36 : 0.22) + z2 * (solid ? 0.62 : 0.60));
      ctx.beginPath();
      ctx.arc(sx, sy, Math.max(0.55, (dotBase + z2 * dotGrow) * (solid ? 1 : 0.9)), 0, Math.PI * 2);
      ctx.fill();
    }

    // 球体轮廓 + 左上高光
    ctx.strokeStyle = rgba(solid ? cAlt : cMain, solid ? 0.26 : 0.36);
    ctx.lineWidth = 1.2;
    ctx.beginPath(); ctx.arc(cx, cy, R, 0, Math.PI * 2); ctx.stroke();
    if (solid) {
      const spec = ctx.createRadialGradient(cx - R * 0.42, cy - R * 0.46, 0, cx - R * 0.42, cy - R * 0.46, R * 0.72);
      spec.addColorStop(0, "rgba(255,255,255,0.46)");
      spec.addColorStop(1, "rgba(255,255,255,0)");
      ctx.fillStyle = spec;
      ctx.beginPath(); ctx.arc(cx, cy, R, 0, Math.PI * 2); ctx.fill();
    }
  }

  // ---------- 模型 3：星云（预烘焙螺旋星云纹理：云气 + 旋臂丝线 + 星点） ----------
  function getNebulaTexture(cMain, cAlt, cThird, solid, pkey) {
    const key = pkey + (solid ? "|s" : "|w");
    let tex = nebTexCache.get(key);
    if (tex) return tex;
    tex = document.createElement("canvas");
    tex.width = tex.height = NEB_TEX;
    const t = tex.getContext("2d");
    const C = NEB_TEX / 2, U = C / NEB_HALF; // 1 个世界单位 = U 像素
    const cosX = Math.cos(0.62), sinX = Math.sin(0.62);
    const f0 = 4.6;

    // 云团：三条旋臂各偏一个主色（青 / 紫 / 粉）+ 弥漫云气，multiply 叠出层次
    t.globalCompositeOperation = "multiply";
    for (let i = 0; i < nebulaParts.length; i++) {
      const p = nebulaParts[i];
      if (p.star) continue;
      const y1 = p.y * cosX - p.z * sinX;
      const z1 = p.y * sinX + p.z * cosX;
      const k = f0 / (f0 - z1 * 0.9);
      const lx = C + p.x * k * U;
      const ly = C - y1 * k * U;
      const size = p.size * 2.9 * k * U;
      let col;
      if (p.arm >= 0) {
        const base = p.arm === 0 ? cMain : (p.arm === 1 ? cAlt : cThird);
        col = mixRgb(base, [255, 255, 255], 0.20 + p.t * 0.22);
      } else {
        const tt = clamp(p.r * 0.78 + p.t * 0.22, 0, 0.98);
        col = tt < 0.5 ? mixRgb(cMain, cAlt, tt / 0.5) : mixRgb(cAlt, cThird, (tt - 0.5) / 0.5);
        col = mixRgb(col, [255, 255, 255], 0.34 + (p.t > 0.8 ? 0.24 : 0));
      }
      const zf = clamp((z1 + 1.1) / 2.2, 0, 1);
      t.globalAlpha = clamp(p.a * (0.40 + 0.45 * zf) * (solid ? 0.86 : 0.62) * 0.82, 0, 1);
      t.drawImage(glowSprite(col), lx - size / 2, ly - size / 2, size, size);
    }
    t.globalCompositeOperation = "source-over";
    t.globalAlpha = 1;

    // 核心亮斑
    const coreCol = mixRgb(cAlt, [255, 255, 255], 0.55);
    const core = t.createRadialGradient(C, C, 0, C, C, U * 0.62);
    core.addColorStop(0, rgba(coreCol, solid ? 0.9 : 0.68));
    core.addColorStop(0.4, rgba(mixRgb(cMain, [255, 255, 255], 0.3), solid ? 0.32 : 0.2));
    core.addColorStop(1, rgba(cMain, 0));
    t.fillStyle = core;
    t.beginPath(); t.arc(C, C, U * 0.62, 0, Math.PI * 2); t.fill();

    // 旋臂丝线（每臂两条）
    for (let arm = 0; arm < 3; arm++) {
      const lineCol = arm === 0 ? cMain : (arm === 1 ? cAlt : cThird);
      for (let line = 0; line < 2; line++) {
        t.beginPath();
        for (let sIdx = 0; sIdx <= 40; sIdx++) {
          const r = 0.12 + (sIdx / 40) * 0.86;
          const ang = arm * (Math.PI * 2 / 3) + r * 2.9 + (line ? 0.15 : -0.08);
          const px3 = Math.cos(ang) * r, pz3 = Math.sin(ang) * r;
          const y1 = -pz3 * sinX;
          const z1 = pz3 * cosX;
          const k = f0 / (f0 - z1 * 0.9);
          const sx = C + px3 * k * U, sy = C - y1 * k * U;
          if (sIdx === 0) t.moveTo(sx, sy); else t.lineTo(sx, sy);
        }
        t.strokeStyle = rgba(lineCol, solid ? (line ? 0.10 : 0.2) : (line ? 0.16 : 0.36));
        t.lineWidth = line ? 1 : 1.2;
        t.stroke();
      }
    }

    // 星点：彩色微粒 + 少数亮白星芯
    for (let i = 0; i < nebulaParts.length; i++) {
      const p = nebulaParts[i];
      if (!p.star) continue;
      const y1 = p.y * cosX - p.z * sinX;
      const z1 = p.y * sinX + p.z * cosX;
      const k = f0 / (f0 - z1 * 0.9);
      const sx = C + p.x * k * U, sy = C - y1 * k * U;
      const a = p.a * (0.45 + 0.55 * clamp((z1 + 1) / 2, 0, 1));
      t.fillStyle = rgba(p.t < 0.5 ? cAlt : cMain, a);
      t.beginPath(); t.arc(sx, sy, Math.max(1, p.size * U * 0.55), 0, Math.PI * 2); t.fill();
      if (p.a > 0.72) {
        t.fillStyle = "rgba(255,255,255," + (a * 0.9).toFixed(3) + ")";
        t.beginPath(); t.arc(sx, sy, Math.max(0.8, p.size * U * 0.26), 0, Math.PI * 2); t.fill();
      }
    }

    nebTexCache.set(key, tex);
    return tex;
  }

  function drawNebula(cx, cy, R, ax, ay, cMain, cAlt, cThird, solid) {
    const pkey = (body.dataset.theme || "iris") + (state.overdrive ? "-od" : "");
    const tex = getNebulaTexture(cMain, cAlt, cThird, solid, pkey);
    const spinT = reduceMotion ? 0 : state.t;
    const size = R * 2 * NEB_HALF;
    const rot = ay * 0.9 + spinT * 0.055; // 水平拖动 / 翻页 → 星云旋转；静止时缓慢自转
    const squash = clamp(1 + (ax + 0.19) * 0.5 + Math.sin(spinT * 0.8) * 0.015, 0.76, 1.12);
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(rot);
    ctx.scale(1, squash);
    ctx.drawImage(tex, -size / 2, -size / 2, size, size);
    ctx.restore();
  }

  // ---------- 翻页 UI 同步 ----------
  function setUIPage(idx) {
    idx = clampPage(idx);
    if (state.uiPage === idx) return;
    state.uiPage = idx;
    if (pageNumEl) pageNumEl.textContent = String(idx + 1).padStart(2, "0");
    navLinks.forEach((b) => b.classList.toggle("active", Number(b.dataset.page) === idx));
    pagerItems.forEach((b) => b.classList.toggle("active", Number(b.dataset.page) === idx));
    try {
      const hash = idx === 0 ? "" : "#" + PAGES[idx];
      history.replaceState(null, "", window.location.pathname + window.location.search + hash);
    } catch (_) {}
  }
  function markInteracted() {
    if (state.interacted) return;
    state.interacted = true;
    if (hint) hint.classList.add("fade");
  }
  function goTo(p) {
    const idx = clampPage(Math.round(p));
    if (idx !== clampPage(Math.round(state.target))) markInteracted();
    state.target = idx;
    setUIPage(idx);
  }
  // 初始页：支持 ?page=2 或 #works / #about / #stack / #contact
  function pageFromLocation() {
    const p = urlParams.get("page");
    if (p !== null && !isNaN(parseInt(p, 10))) return clampPage(parseInt(p, 10) - 1);
    const h = (window.location.hash || "").replace("#", "").toLowerCase();
    const map = { hero: 0, top: 0, about: 1, works: 2, stack: 3, contact: 4 };
    return Object.prototype.hasOwnProperty.call(map, h) ? map[h] : 0;
  }
  const startPage = pageFromLocation();
  state.target = state.turn = startPage;
  setUIPage(startPage);

  // ---------- 交互：拖动旋转翻页 / 滚轮 / 键盘 ----------
  const turnPx = () => (isMobile() ? 220 : 340);
  function clampPitchOffset(v) { return clamp(v, -0.55, 0.55); }

  window.addEventListener("pointermove", (e) => {
    state.px = (e.clientX / W - 0.5) * 2;
    state.py = (e.clientY / H - 0.5) * 2;
    if (!state.dragging) return;
    const dx = e.clientX - state.lastX;
    const dy = e.clientY - state.lastY;
    const now = performance.now();
    state.moved += Math.abs(dx) + Math.abs(dy);
    const prevTurn = state.turn;
    // 向左拖动 → 下一页（与内容左移方向一致）
    state.turn = clampPage(state.dragStartTurn - (e.clientX - state.downX) / turnPx());
    const dtm = Math.max(1, now - state.lastMoveAt);
    state.turnVel = state.turnVel * 0.55 + ((state.turn - prevTurn) / dtm) * 0.45;
    state.pitchUserTarget = clampPitchOffset(state.pitchStart + (e.clientY - state.downY) * 0.0038);
    state.lastX = e.clientX;
    state.lastY = e.clientY;
    state.lastMoveAt = now;
    state.target = state.turn;
    if (state.moved > 24) markInteracted();
  }, { passive: true });

  window.addEventListener("pointerdown", (e) => {
    if (e.button !== undefined && e.button !== 0) return;
    if (e.isPrimary === false) return;
    if (e.target.closest && e.target.closest("a, button, input, textarea, .site-header")) return;
    state.dragging = true;
    state.moved = 0;
    state.dragStartTurn = state.turn;
    state.pitchStart = state.pitchUserTarget;
    state.downX = state.lastX = e.clientX;
    state.downY = state.lastY = e.clientY;
    state.lastMoveAt = performance.now();
    state.turnVel = 0;
    state.target = state.turn;
    body.classList.add("dragging");
  });

  function endDrag(commit) {
    if (!state.dragging) return;
    state.dragging = false;
    body.classList.remove("dragging");
    if (commit) {
      let t = state.turn;
      if (state.moved > 24) {
        const fling = clamp(state.turnVel * 160, -0.75, 0.75);
        t += fling * 0.55;
      }
      state.target = clampPage(Math.round(t));
    } else {
      state.target = clampPage(Math.round(state.turn));
    }
    state.turnVel = 0;
  }
  window.addEventListener("pointerup", (e) => {
    if (!state.dragging) return;
    const wasTap = state.moved < 8;
    endDrag(true);
    if (wasTap) handleTap(e.clientX, e.clientY);
  });
  window.addEventListener("pointercancel", () => endDrag(false));

  // 滚轮：累积滚动量，超过阈值翻转一页
  let wheelAcc = 0, wheelResetTimer = null, wheelLockUntil = 0;
  window.addEventListener("wheel", (e) => {
    if (e.ctrlKey) return;
    e.preventDefault();
    const now = performance.now();
    const raw = Math.abs(e.deltaY) >= Math.abs(e.deltaX) ? e.deltaY : e.deltaX;
    const delta = e.deltaMode === 1 ? raw * 32 : raw;
    if (now < wheelLockUntil) return;
    markInteracted();
    wheelAcc += delta;
    clearTimeout(wheelResetTimer);
    wheelResetTimer = setTimeout(() => { wheelAcc = 0; }, 180);
    if (Math.abs(wheelAcc) >= 60) {
      const dir = Math.sign(wheelAcc);
      wheelAcc = 0;
      wheelLockUntil = now + 620;
      goTo(clampPage(Math.round(state.target) + dir));
    }
  }, { passive: false });

  window.addEventListener("keydown", (e) => {
    if (e.metaKey || e.ctrlKey || e.altKey) return;
    const k = e.key;
    const lower = k.toLowerCase();
    if (k === "ArrowRight" || k === "ArrowDown" || k === "PageDown" || k === " ") {
      e.preventDefault();
      goTo(clampPage(Math.round(state.target) + 1));
    } else if (k === "ArrowLeft" || k === "ArrowUp" || k === "PageUp") {
      e.preventDefault();
      goTo(clampPage(Math.round(state.target) - 1));
    } else if (k === "Home") {
      e.preventDefault();
      goTo(0);
    } else if (k === "End") {
      e.preventDefault();
      goTo(TOTAL_PAGES - 1);
    } else if (/^[1-5]$/.test(k)) {
      goTo(parseInt(k, 10) - 1);
    } else if (lower === "e") {
      toggleOverdrive();
    } else if (lower === "v") {
      toggleRenderMode();
    }
  });

  window.addEventListener("hashchange", () => {
    const p = pageFromLocation();
    if (p !== clampPage(Math.round(state.target))) goTo(p);
  });

  // 页面内按钮（导航、分页、CTA）统一走 data-page
  document.querySelectorAll("button[data-page]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const p = parseInt(btn.dataset.page, 10);
      if (isNaN(p)) return;
      markInteracted();
      goTo(p);
    });
  });

  document.addEventListener("visibilitychange", () => { state.visible = !document.hidden; });

  function toggleOverdrive() {
    state.overdrive = !state.overdrive;
    body.classList.toggle("overdrive", state.overdrive);
    showToast(state.overdrive ? "// 高对比模式 · 按 E 退出" : "// 恢复标准配色");
  }

  function handleTap(x, y) {
    if (state.model === "geometry" && state.hovered >= 0 && projects[state.hovered]) {
      window.open(projects[state.hovered].html_url, "_blank", "noopener");
      return;
    }
    const c = state.center;
    if (Math.hypot(x - c.x, y - c.y) < state.stageScale * 0.95) {
      const now = Date.now();
      if (now - state.lastCoreClick < 1600) state.coreClicks++;
      else state.coreClicks = 1;
      state.lastCoreClick = now;
      if (state.coreClicks >= 5) { state.coreClicks = 0; toggleOverdrive(); }
    }
  }

  // ---------- 渲染循环 ----------
  let fpsFrames = 0, fpsLast = performance.now(), hudTick = 0;

  function render(now) {
    requestAnimationFrame(render);
    if (!state.visible) return;

    ctx.clearRect(0, 0, W, H);
    if (!reduceMotion) state.t += 0.008;

    // 翻页位置平滑
    if (!state.dragging) {
      const k = reduceMotion ? 0.4 : 0.115;
      state.turn += (state.target - state.turn) * k;
      if (Math.abs(state.target - state.turn) < 0.0004) state.turn = state.target;
    }
    state.pitchUser += (state.pitchUserTarget - state.pitchUser) * 0.1;

    const turn = state.turn;
    const uiPage = clampPage(Math.round(state.dragging ? turn : state.target));
    setUIPage(uiPage);

    // 页面内容转场：随旋转进度滑动 + 淡入淡出（无重叠鬼影）
    const slide = isMobile() ? 34 : 72;
    for (let i = 0; i < pageEls.length; i++) {
      const el = pageEls[i];
      const d = i - turn;
      const ad = Math.abs(d);
      if (ad >= 1) {
        if (el.style.visibility !== "hidden") { el.style.visibility = "hidden"; el.style.opacity = "0"; }
        el.style.pointerEvents = "none";
        if (el.getAttribute("aria-hidden") !== "true") el.setAttribute("aria-hidden", "true");
        continue;
      }
      el.style.visibility = "visible";
      const op = clamp(1 - ad * 2.3, 0, 1);
      el.style.opacity = op.toFixed(3);
      // 下一页从右侧滑入；向左拖动时当前页向左滑出
      el.style.transform = "translate3d(" + (d * slide).toFixed(1) + "px," + (d * 10).toFixed(1) + "px,0)";
      const interactive = ad < 0.3;
      el.style.pointerEvents = interactive ? "auto" : "none";
      const aria = interactive ? "false" : "true";
      if (el.getAttribute("aria-hidden") !== aria) el.setAttribute("aria-hidden", aria);
      el.style.zIndex = ad < 0.5 ? "2" : "1";
    }

    // 舞台与配色
    const stage = getStage();
    const cx = stage.x - state.px * (isMobile() ? 8 : 22);
    const cy = stage.y - state.py * (isMobile() ? 6 : 16);
    const baseScale = stage.scale;
    state.center = { x: cx, y: cy };
    state.stageScale = baseScale;

    const P = palette();
    const od = state.overdrive;
    const cMain = od ? P.overdrive : P.core;
    const cAlt = od ? mixRgb(P.overdrive, [120, 122, 130], 0.45) : P.alt;
    const cThird = od ? P.overdrive : P.accent;

    // 模型姿态：每页一个俯仰关键帧，叠加用户拖拽倾角与指针视差
    const f = turn - Math.floor(turn);
    const i0 = clampPage(Math.floor(turn));
    const i1 = clampPage(i0 + 1);
    const ks = f * f * (3 - 2 * f);
    const keyPitch = PITCH_KEYS[i0] + (PITCH_KEYS[i1] - PITCH_KEYS[i0]) * ks;
    const bob = reduceMotion ? 0 : Math.sin(state.t * 0.7) * 0.03;
    const ax = keyPitch + state.pitchUser + state.py * 0.12 + bob;
    const spinT = reduceMotion ? 0 : state.t;
    const modelKey = state.model;
    const turnRad = MODELS[modelKey].turnRad;
    // 向左拖动 → 翻页进度 +1，同时模型正面朝手指方向（左）转动
    let ay = -turn * turnRad + state.px * 0.14;
    if (modelKey === "earth") ay += spinT * 0.085;
    else if (modelKey === "geometry") ay += spinT * 0.06;

    // 模型切换入场
    const born = clamp((now - state.modelBorn) / 520, 0, 1);
    const appearEase = 1 - Math.pow(1 - born, 3);
    const mScale = baseScale * (0.84 + 0.16 * appearEase);

    // 背景微粒
    for (let i = 0; i < stars.length; i++) {
      const s = stars[i];
      if (!reduceMotion) s.y -= s.s * 0.5;
      if (s.y < -2) { s.y = H + 2; s.x = Math.random() * W; }
      ctx.fillStyle = rgba(cMain, s.a * 0.24);
      ctx.beginPath();
      ctx.arc(s.x - state.px * 6, s.y - state.py * 6, s.r * 0.9, 0, Math.PI * 2);
      ctx.fill();
    }

    // 模型
    state.hovered = -1;
    ctx.save();
    ctx.globalAlpha = 0.2 + 0.8 * appearEase;
    if (modelKey === "earth") {
      drawEarth(cx, cy, mScale * 1.02, ax, ay, cMain, cAlt, cThird, state.solid);
    } else if (modelKey === "nebula") {
      drawNebula(cx, cy, mScale, ax, ay, cMain, cAlt, cThird, state.solid);
    } else {
      drawGeometry(cx, cy, mScale, ax, ay, cMain, cAlt, cThird, state.solid);
    }
    ctx.restore();

    // 旋转进度环（压在模型之上，同时提示翻页进度）
    drawGauge(cx, cy, baseScale * 1.30, turn, cMain, cAlt, cThird);

    // 切换模型时的一圈扩散涟漪
    if (born < 1) {
      const rr = baseScale * (0.72 + 0.8 * appearEase);
      ctx.strokeStyle = rgba(cAlt, (1 - born) * 0.45);
      ctx.lineWidth = 1.5;
      ctx.beginPath(); ctx.arc(stage.x, stage.y, rr, 0, Math.PI * 2); ctx.stroke();
    }

    // 作品节点悬停提示（仅几何模型）
    if (modelKey === "geometry" && state.hovered >= 0 && projects[state.hovered] && !state.dragging) {
      const n = nodeScreen.find((x) => x.index === state.hovered);
      if (n) {
        ctx.strokeStyle = rgba(P.accent, 0.9);
        ctx.lineWidth = 1.5;
        ctx.beginPath(); ctx.arc(n.x, n.y, 16, 0, Math.PI * 2); ctx.stroke();
        tip.innerHTML = "<strong>" + esc(projects[state.hovered].name) + "</strong><span>" + esc(projects[state.hovered].language || "Code") + " · 点击打开仓库 ↗</span>";
        tip.hidden = false;
        tip.style.left = Math.min(W - 250, Math.max(12, n.x + 18)) + "px";
        tip.style.top = Math.min(H - 70, Math.max(12, n.y - 20)) + "px";
      }
    } else {
      tip.hidden = true;
    }

    // HUD
    fpsFrames++;
    if (now - fpsLast >= 1000) {
      hudFps.textContent = Math.round(fpsFrames * 1000 / (now - fpsLast)) + " FPS";
      fpsFrames = 0; fpsLast = now;
    }
    hudTick++;
    if (hudTick % 6 === 0) {
      hudCoords.textContent = "X " + (((ay % 6.2832) + 6.2832) % 6.2832).toFixed(2) + " · Y " + ax.toFixed(2);
    }
  }

  loadRepos().then(() => requestAnimationFrame(render));
})();
