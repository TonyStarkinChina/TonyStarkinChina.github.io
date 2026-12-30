/* =========================================================================
   TonyStarkinChina · Interactive 3D Code Universe — Deck Edition v2
   纯原生 JS，无第三方依赖；可直接在 GitHub Pages 运行。
   交互核心：拖动 / 滚轮 / 方向键旋转右侧 3D 模型（几何 / 地球 / 星云 /
             螺旋 / 星环 / 太阳系），转动角度与页面进度绑定，转到下一页。
   每个页面 = 模型上的一个站点（01–05），当前站点用一条渐变曲线连到左侧文字。
   入场：先只有模型 → 旋转 → 模型落位到右侧 → 文字与界面出现（任意输入可跳过）。
   模块：CONFIG → 工具 → STATE/BOOT → THEME/MODEL → GITHUB DATA →
         3D ENGINE（几何/地球/星云/螺旋/星环/太阳系）→ 站点与连线 → DECK CONTROLLER
   ========================================================================= */
(function () {
  "use strict";
  const TAU = Math.PI * 2;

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
  // 六套可切换的三维模型；turnRad = 翻过一页时模型额外转过的弧度；introSpin = 入场旋转圈数
  const MODELS = {
    geometry: { label: "几何", turnRad: TAU / 5, introSpin: 1.5 },
    earth: { label: "地球", turnRad: TAU / 5, introSpin: 1.0 },
    nebula: { label: "星云", turnRad: TAU / 5, introSpin: 0.72 },
    helix: { label: "螺旋", turnRad: TAU / 5, introSpin: 1.4 },
    torus: { label: "星环", turnRad: TAU / 5, introSpin: 1.2 },
    solar: { label: "太阳系", turnRad: TAU / 5, introSpin: 1.05 }
  };
  // 激活站点在模型上的方位角（朝向左侧文字的左前方）
  const STATION_FOCUS = -0.32;
  const PAGES = ["hero", "about", "works", "stack", "contact"];
  const TOTAL_PAGES = PAGES.length;
  const FOCAL = 5.2;
  const PITCH_KEYS = [-0.20, 0.10, -0.06, 0.16, -0.18];
  // 入场时间轴（毫秒，相对 introStart）
  const T_SPIN = 220, T_SPIN_DUR = 1150;
  const T_GLIDE = 620, T_GLIDE_DUR = 980;
  const T_UI = 1480;
  const T_CONTENT = 1540, T_CONTENT_DUR = 620;
  const T_CONN = 1760, T_CONN_DUR = 620;
  const T_END = 2420;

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
  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  // ---------- 小工具 ----------
  function esc(str) {
    return String(str || "").replace(/[&<>"']/g, (c) => ({
      "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"
    }[c]));
  }
  function clamp(v, a, b) { return Math.max(a, Math.min(b, v)); }
  function clampPage(v) { return clamp(v, 0, TOTAL_PAGES - 1); }
  function lerp(a, b, t) { return a + (b - a) * t; }
  function easeOutCubic(x) { return 1 - Math.pow(1 - x, 3); }
  function easeInOutCubic(x) { return x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2; }
  function mixRgb(a, b, t) {
    return [
      Math.round(a[0] + (b[0] - a[0]) * t),
      Math.round(a[1] + (b[1] - a[1]) * t),
      Math.round(a[2] + (b[2] - a[2]) * t)
    ];
  }
  function rgba(c, a) {
    return "rgba(" + c[0] + "," + c[1] + "," + c[2] + "," + (Math.round(clamp(a, 0, 1) * 1000) / 1000) + ")";
  }
  function palette() {
    return THEMES[body.dataset.theme || "iris"] || THEMES.iris;
  }
  function tracePath(pts) {
    ctx.beginPath();
    for (let i = 0; i < pts.length; i++) {
      if (i) ctx.lineTo(pts[i][0], pts[i][1]); else ctx.moveTo(pts[i][0], pts[i][1]);
    }
  }
  function polyPath(pts) {
    tracePath(pts);
    ctx.closePath();
  }

  // ---------- 运行状态 ----------
  const state = {
    // 翻页
    target: 0,          // 目标页
    turn: 0,            // 平滑后的连续页位置
    uiPage: -1,         // 当前同步到 UI 的页
    dragging: false,
    dragStartTurn: 0,
    downX: 0, downY: 0, lastX: 0, lastY: 0,
    moved: 0, lastMoveAt: 0, turnVel: 0,
    pitchStart: 0,
    // 朝向
    px: 0, py: 0,        // 指针归一化视差
    pitchUser: 0, pitchUserTarget: 0,
    // 引擎
    t: 0,
    overdrive: false,
    solid: false,
    coreClicks: 0, lastCoreClick: 0,
    visible: true,
    model: "geometry",
    modelBorn: 0,
    center: { x: 0, y: 0 },
    stageScale: 160,
    // 入场与连线
    introStart: 0,
    reveal: 1,
    curveBorn: 0,
    // 连线弹性（翻页速度 → 弯曲）
    prevTurn: 0, turnSm: 0, curveBow: 0,
    // 太阳系追踪：相机随激活行星反向旋转，让当前页行星停在左前方焦点
    solarTrack: 0, solarSnap: true
  };

  // ---------- BOOT ----------
  const boot = document.getElementById("boot");
  const bootFill = document.getElementById("boot-bar-fill");
  const bootSkip = document.getElementById("boot-skip");
  let bootFinished = false;
  function startIntro() {
    if (state.introStart > 0) return;
    if (reduceMotion) {
      state.introStart = performance.now() - T_END - 20;
      body.classList.remove("intro");
      return;
    }
    state.introStart = performance.now();
  }
  function finishBoot() {
    if (bootFinished) return;
    bootFinished = true;
    boot.classList.add("done");
    startIntro();
    setTimeout(() => { boot.style.display = "none"; }, 340);
  }
  if (sessionStorage.getItem("tsc_boot_seen") === "1") {
    finishBoot();
  } else {
    let p = 0;
    const timer = setInterval(() => {
      p = Math.min(100, p + 22 + Math.random() * 24);
      bootFill.style.width = p + "%";
      if (p >= 100) {
        clearInterval(timer);
        sessionStorage.setItem("tsc_boot_seen", "1");
        setTimeout(finishBoot, 90);
      }
    }, 55);
    bootSkip.addEventListener("click", () => {
      sessionStorage.setItem("tsc_boot_seen", "1");
      finishBoot();
    });
    setTimeout(finishBoot, 900); // 兜底：绝不长时间挡住内容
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

  // ---------- 模型切换（几何 / 地球 / 星云 / 螺旋 / 星环）与渲染模式 ----------
  const modelBtns = Array.from(document.querySelectorAll(".model-switch .seg-btn"));
  function setModel(name) {
    const key = MODELS[name] ? name : "geometry";
    state.model = key;
    if (key === "solar") state.solarSnap = true;
    state.modelBorn = performance.now();
    state.curveBorn = performance.now();
    body.dataset.model = key;
    modelBtns.forEach((b) => {
      const on = b.dataset.model === key;
      b.classList.toggle("active", on);
      b.setAttribute("aria-pressed", on ? "true" : "false");
    });
    try { localStorage.setItem("tsc_model", key); } catch (_) {}
  }
  modelBtns.forEach((btn) => btn.addEventListener("click", () => {
    if (state.model === btn.dataset.model) return;
    setModel(btn.dataset.model);
  }));

  const hudModeBtn = document.getElementById("mode-toggle");
  const hudMode = document.getElementById("hud-mode");
  const hudFps = document.getElementById("hud-fps");
  function toggleRenderMode() {
    state.solid = !state.solid;
    hudMode.textContent = state.solid ? "SOLID" : "WIREFRAME";
    showToast(state.solid ? "实体渲染 · 按 V 切回线框" : "线框渲染 · 按 V 切到实体");
  }
  if (hudModeBtn) hudModeBtn.addEventListener("click", toggleRenderMode);
  if (urlParams.get("mode") === "solid") {
    state.solid = true;
    hudMode.textContent = "SOLID";
  }
  const savedModel = (() => { try { return localStorage.getItem("tsc_model"); } catch (_) { return null; } })();
  setModel(urlParams.get("model") || savedModel || "geometry");
  state.modelBorn = 0; // 首次加载不做切换涟漪，交给入场动画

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
      const desc = r.description || "";
      const stars = r.stargazers_count || 0;
      const item = document.createElement("article");
      item.dataset.lang = lang;
      if (i === 0) {
        item.className = "work-item work-feature";
        item.innerHTML =
          '<div class="work-feature-main">' +
            '<div class="work-feature-top"><span class="work-index">01</span><span>精选</span></div>' +
            '<h3>' + esc(r.name) + '</h3>' +
            (desc ? '<p>' + esc(desc) + '</p>' : '') +
          '</div>' +
          '<div class="work-feature-side">' +
            '<span class="work-meta">' + esc(lang) + (stars ? ' · ' + stars + ' ★' : '') + '</span>' +
            '<a class="btn btn-ghost" href="' + esc(r.html_url) + '" target="_blank" rel="noopener">查看源码 ↗</a>' +
          '</div>';
      } else {
        item.className = "work-item work-row";
        item.innerHTML =
          '<a class="work-row-link" style="display:contents" href="' + esc(r.html_url) + '" target="_blank" rel="noopener">' +
            '<span class="work-index">' + String(i + 1).padStart(2, "0") + '</span>' +
            '<span class="work-row-main"><strong class="work-row-title">' + esc(r.name) + '</strong>' +
              (desc ? '<span class="work-row-desc">' + esc(desc) + '</span>' : '') + '</span>' +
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
      const ctrl = typeof AbortController !== "undefined" ? new AbortController() : null;
      const timer = ctrl ? setTimeout(() => ctrl.abort(), 7000) : null;
      const res = await fetch("https://api.github.com/users/" + GITHUB_USER + "/repos?sort=updated&per_page=30&type=owner", {
        headers: { Accept: "application/vnd.github+json" },
        signal: ctrl ? ctrl.signal : undefined
      });
      if (timer) clearTimeout(timer);
      if (res.ok) {
        const data = await res.json();
        let list = data.filter((r) => !r.fork && !r.archived);
        if (!list.length) list = data.slice();
        total = list.length;
        repos = list.slice(0, maxShownRepos());
        sourceBadge.textContent = "LIVE";
        sourceBadge.classList.remove("fallback");
      }
    } catch (err) {
      console.warn("GitHub API 不可用，使用内置占位项目：", err);
    }
    if (!repos || !repos.length) {
      repos = FALLBACK_REPOS;
      total = repos.length;
      sourceBadge.textContent = "LOCAL";
      sourceBadge.classList.add("fallback");
    }
    projects = repos;
    if (statRepos) statRepos.textContent = String(total);
    renderFilters(repos);
    renderCards(repos);
    measureAnchors();
    return repos;
  }

  // ---------- 3D ENGINE（Canvas 2D 真三维投影，无 WebGL / 库依赖） ----------
  const canvas = document.getElementById("scene");
  const ctx = canvas.getContext("2d");
  const headerEl = document.querySelector(".site-header");
  const pageEls = Array.from(document.querySelectorAll(".deck-pages .page"));
  const navLinks = Array.from(document.querySelectorAll(".nav-link"));
  const pagerItems = Array.from(document.querySelectorAll(".pager-item"));
  const pageNumEl = document.getElementById("page-num");

  let W = 0, H = 0, DPR = 1;
  let anchorBase = [];
  const isMobile = () => W < 880;
  function resize() {
    DPR = Math.min(window.devicePixelRatio || 1, 2);
    W = window.innerWidth;
    H = window.innerHeight;
    canvas.width = Math.round(W * DPR);
    canvas.height = Math.round(H * DPR);
    ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
    measureAnchors();
  }
  window.addEventListener("resize", resize);
  resize();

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
    [0, 11, 5], [0, 5, 1], [0, 1, 7], [0, 7, 10], [0, 10, 11],
    [1, 5, 9], [5, 11, 4], [11, 10, 2], [10, 7, 6], [7, 1, 8],
    [3, 9, 4], [3, 4, 2], [3, 2, 6], [3, 6, 8], [3, 8, 9],
    [4, 9, 5], [2, 4, 11], [6, 2, 10], [8, 6, 7], [9, 8, 1]
  ];
  const OCT_V = [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]];
  const OCT_E = [[0, 2], [2, 1], [1, 3], [3, 0], [0, 4], [4, 2], [2, 5], [5, 0], [1, 4], [4, 3], [3, 5], [5, 1]];

  // 背景微粒
  let stars = [];
  function buildStars() {
    const n = isMobile() ? 20 : 56;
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

  // 星云粒子（三条旋臂 + 弥漫云气 + 立体星点）：全部存三维坐标，渲染时逐点透视投影
  const NEB_TILT = 0.62;                            // 星系盘倾角
  const NEB_ST_R = [0.84, 0.56, 0.92, 0.64, 0.44];  // 5 个页面站点在星系盘上的半径
  const NEB_ST_H = [0.05, -0.04, 0.06, -0.03, 0.04];
  const nebulaParts = [];
  (function buildNebula() {
    let seed = 20261230;
    function rnd() { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; }
    // 旋臂云团（300）：细碎云团沿对数螺旋排布，让三条旋臂的结构清楚可辨
    for (let i = 0; i < 300; i++) {
      const arm = i % 3;
      const r = 0.08 + Math.pow(rnd(), 0.88) * 1.0;
      const ang = arm * (TAU / 3) + r * 3.35 + (rnd() - 0.5) * (0.34 - r * 0.12);
      const y = (rnd() - 0.5) * (0.04 + r * 0.09);
      nebulaParts.push({
        star: false, arm: arm, r: r,
        x: Math.cos(ang) * r, y: y, z: Math.sin(ang) * r,
        size: (0.038 + rnd() * 0.042) * (0.55 + r * 0.9),
        t: rnd(), a: 0.58 + rnd() * 0.42, spin: 0.42 + rnd() * 0.16
      });
    }
    // 弥漫云气（130）：盘内留厚度，转动时有明显的前后遮挡与视差
    for (let i = 0; i < 130; i++) {
      const r = 0.14 + Math.pow(rnd(), 0.82) * 0.94;
      const ang = rnd() * TAU;
      const y = (rnd() - 0.5) * 0.44 * (0.3 + r * 0.7);
      nebulaParts.push({
        star: false, arm: -1, r: r,
        x: Math.cos(ang) * r, y: y, z: Math.sin(ang) * r,
        size: 0.13 + rnd() * 0.11,
        t: rnd(), a: 0.20 + rnd() * 0.22, spin: 0.55 + rnd() * 0.6
      });
    }
    // 星点（150）：分布在一个扁球体内
    for (let i = 0; i < 150; i++) {
      const r = 0.12 + Math.pow(rnd(), 0.62) * 1.08;
      const ang = rnd() * TAU;
      const lat = (rnd() - 0.5) * 1.1;
      const cl = Math.cos(lat);
      nebulaParts.push({
        star: true, arm: -1, r: r,
        x: Math.cos(ang) * cl * r, y: Math.sin(lat) * r * 0.7, z: Math.sin(ang) * cl * r,
        size: 0.012 + rnd() * 0.016,
        t: rnd(), a: 0.45 + rnd() * 0.5, spin: 1
      });
    }
  })();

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
  // 把颜色量化到 16 级，保证星云粒子共用少量柔光贴图
  function quantRgb(c) {
    return [
      Math.min(255, Math.round(c[0] / 16) * 16),
      Math.min(255, Math.round(c[1] / 16) * 16),
      Math.min(255, Math.round(c[2] / 16) * 16)
    ];
  }

  // 投影与旋转（y 向上为 projectU，y 向下为 project）
  function rotate(p, ax, ay) {
    let x = p[0], y = p[1], z = p[2];
    let c = Math.cos(ax), s = Math.sin(ax);
    const y1 = y * c - z * s, z1 = y * s + z * c;
    c = Math.cos(ay); s = Math.sin(ay);
    return [x * c + z1 * s, y1, -x * s + z1 * c];
  }
  function project(p, cx, cy, scale, focal) {
    const z = p[2];
    const k = (focal || FOCAL) / ((focal || FOCAL) - z);
    return [cx + p[0] * scale * k, cy + p[1] * scale * k, z];
  }
  function projectU(p, cx, cy, scale, focal) {
    const z = p[2];
    const k = (focal || FOCAL) / ((focal || FOCAL) - z);
    return [cx + p[0] * scale * k, cy - p[1] * scale * k, z];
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

  // 舞台几何：桌面端在右侧，移动端在上方
  function getStage() {
    const headerH = headerEl ? headerEl.offsetHeight : 56;
    const deckH = H - headerH;
    if (isMobile()) {
      const short = H < 760;
      return {
        x: W * 0.5,
        y: headerH + deckH * (short ? 0.155 : 0.185),
        scale: Math.min(W * (short ? 0.155 : 0.17), deckH * 0.095)
      };
    }
    return {
      x: W * 0.725,
      y: headerH + deckH * 0.455,
      scale: Math.min(W * 0.125, deckH * 0.19)
    };
  }

  // ---------- 站点（每页 = 模型的一部分） ----------
  let stationPts = [];

  // ---------- 模型 1：几何（二十面体核心 + 轨道环 + 5 个页面站点） ----------
  const GEO_STN_Y = [0.42, -0.30, 0.16, -0.44, 0.26];
  function drawGeometry(cx, cy, S, ax, ay, cMain, cAlt, cThird, solid) {
    // 轨道环
    for (let r = 0; r < 3; r++) {
      const ringR = 1.14 + r * 0.20;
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
        polyPath(f.pts);
        ctx.fill();
      });
    }

    drawWire(outer, ICO_E, cx, cy, S, cMain, solid ? 1.05 : 1.0, 1.35, cAlt);
    drawWire(inner, OCT_E, cx, cy, S * 0.52, cThird, 0.72, 1.1, cMain);

    // 5 个页面站点：分布在轨道上，随模型旋转；转到第 i 页时站点 i 停在左前方
    const turnRad = MODELS.geometry.turnRad;
    for (let i = 0; i < TOTAL_PAGES; i++) {
      const phi = STATION_FOCUS + i * turnRad;
      const rr = 1.44;
      const p = rotate([rr * Math.sin(phi), GEO_STN_Y[i], rr * Math.cos(phi)], ax, ay);
      const sp = project(p, cx, cy, S, FOCAL);
      stationPts[i] = { x: sp[0], y: sp[1], d: clamp(p[2] / rr, -1, 1) };
    }
  }

  // ---------- 模型 2：地球（大陆点阵 + 经纬网 + 大气光晕） ----------
  const EARTH_STN_LAT = [0.56, -0.22, 0.10, -0.44, 0.32];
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
      const g = ctx.createRadialGradient(cx - R * 0.36, cy - R * 0.4, R * 0.08, cx, cy, R * 1.04);
      g.addColorStop(0, rgba(mixRgb([255, 255, 255], cMain, 0.10), 0.98));
      g.addColorStop(0.45, rgba(mixRgb([255, 255, 255], cMain, 0.30), 0.98));
      g.addColorStop(0.8, rgba(mixRgb([255, 255, 255], cAlt, 0.46), 0.98));
      g.addColorStop(1, rgba(mixRgb([255, 255, 255], cAlt, 0.68), 0.98));
      ctx.fillStyle = g;
      ctx.beginPath(); ctx.arc(cx, cy, R, 0, Math.PI * 2); ctx.fill();
    } else {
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

    // 站点：球面上的 5 个经纬点
    const tr = MODELS.earth.turnRad;
    for (let i = 0; i < TOTAL_PAGES; i++) {
      const lat = EARTH_STN_LAT[i], lon = STATION_FOCUS + i * tr;
      const cl = Math.cos(lat);
      const rp = rotate([cl * Math.sin(lon), Math.sin(lat), cl * Math.cos(lon)], aX, aY);
      stationPts[i] = { x: cx + rp[0] * R, y: cy - rp[1] * R, d: clamp(rp[2], -1, 1) };
    }
  }

  // ---------- 模型 3：星云（三维粒子云，逐点透视投影 + 深度排序） ----------
  function drawNebula(cx, cy, R, ax, ay, cMain, cAlt, cThird, solid) {
    const aX = ax + NEB_TILT;
    const spinT = reduceMotion ? 0 : state.t;
    const baseA = ctx.globalAlpha;

    // 1) 星系核心柔光
    const core = ctx.createRadialGradient(cx, cy, 0, cx, cy, R * 0.95);
    core.addColorStop(0, rgba(mixRgb(cAlt, [255, 255, 255], 0.55), solid ? 0.62 : 0.42));
    core.addColorStop(0.34, rgba(mixRgb(cMain, [255, 255, 255], 0.25), solid ? 0.26 : 0.16));
    core.addColorStop(1, rgba(cMain, 0));
    ctx.fillStyle = core;
    ctx.beginPath(); ctx.arc(cx, cy, R * 0.95, 0, TAU); ctx.fill();

    // 2) 旋臂丝线（三维螺旋线，逐段按深度淡出）
    for (let arm = 0; arm < 3; arm++) {
      const lineCol = arm === 0 ? cMain : (arm === 1 ? cAlt : cThird);
      for (let line = 0; line < 2; line++) {
        let px = 0, py = 0, pz = 0, has = false;
        for (let k = 0; k <= 44; k++) {
          const rr = 0.10 + (k / 44) * 0.98;
          const ang = arm * (TAU / 3) + rr * 3.35 + (line ? 0.13 : -0.07) + spinT * 0.045;
          const y = (line ? 0.018 : -0.012) + Math.sin(rr * 7.5 + arm * 2.1) * 0.04 * rr;
          const rp = rotate([Math.cos(ang) * rr, y, Math.sin(ang) * rr], aX, ay);
          const sp = projectU(rp, cx, cy, R, FOCAL);
          if (has) {
            const dk = clamp(((rp[2] + pz) / 2 + 1.0) / 2.0, 0, 1);
            ctx.strokeStyle = rgba(lineCol, (solid ? 0.09 : 0.07) + (solid ? 0.17 : 0.25) * dk);
            ctx.lineWidth = 0.85 + 0.65 * dk;
            ctx.beginPath(); ctx.moveTo(px, py); ctx.lineTo(sp[0], sp[1]); ctx.stroke();
          }
          px = sp[0]; py = sp[1]; pz = rp[2]; has = true;
        }
      }
    }

    // 3) 粒子：逐点旋转 + 透视投影 + 按 z 排序（远 → 近）
    const list = [];
    for (let i = 0; i < nebulaParts.length; i++) {
      const p = nebulaParts[i];
      const sw = reduceMotion ? 0 : -spinT * p.spin * 0.22;   // 差速自转，星系像在缓慢流动
      const rp = rotate([p.x, p.y, p.z], aX, ay + sw);
      const k = FOCAL / (FOCAL - rp[2]);
      list.push({ p: p, x: cx + rp[0] * R * k, y: cy - rp[1] * R * k, z: rp[2], k: k });
    }
    list.sort((u, v) => u.z - v.z);
    for (let i = 0; i < list.length; i++) {
      const it = list[i], p = it.p;
      const depth = clamp((it.z + 1.05) / 2.1, 0, 1);
      if (p.star) {
        const rr = Math.max(0.7, p.size * R * it.k * 0.9);
        const a = p.a * (0.26 + 0.62 * depth);
        ctx.globalAlpha = baseA;
        ctx.fillStyle = rgba(p.t < 0.5 ? cAlt : cMain, a * 0.9);
        ctx.beginPath(); ctx.arc(it.x, it.y, rr, 0, TAU); ctx.fill();
        if (p.a > 0.72) {
          ctx.fillStyle = "rgba(255,255,255," + (a * 0.9).toFixed(3) + ")";
          ctx.beginPath(); ctx.arc(it.x, it.y, rr * 0.42, 0, TAU); ctx.fill();
        }
        continue;
      }
      let col;
      if (p.arm >= 0) {
        const base = p.arm === 0 ? cMain : (p.arm === 1 ? cAlt : cThird);
        col = mixRgb(base, [255, 255, 255], 0.18 + p.t * 0.24);
      } else {
        const tt = clamp(p.r * 0.78 + p.t * 0.22, 0, 0.98);
        col = tt < 0.5 ? mixRgb(cMain, cAlt, tt / 0.5) : mixRgb(cAlt, cThird, (tt - 0.5) / 0.5);
        col = mixRgb(col, [255, 255, 255], 0.28 + (p.t > 0.8 ? 0.22 : 0));
      }
      const size = p.size * R * it.k * 3.1;
      const a = clamp(p.a * (0.26 + 0.60 * depth) * (solid ? 0.98 : 0.80), 0, 1);
      ctx.globalAlpha = baseA * a;
      ctx.drawImage(glowSprite(quantRgb(col)), it.x - size / 2, it.y - size / 2, size, size);
    }
    ctx.globalAlpha = baseA;

    // 4) 站点：星系盘上的 5 个点（与粒子同一套三维旋转）
    const turnRad = MODELS.nebula.turnRad;
    for (let i = 0; i < TOTAL_PAGES; i++) {
      const phi = STATION_FOCUS + i * turnRad;
      const rr = NEB_ST_R[i];
      const rp = rotate([rr * Math.sin(phi), NEB_ST_H[i], rr * Math.cos(phi)], aX, ay);
      const sp = projectU(rp, cx, cy, R, FOCAL);
      stationPts[i] = { x: sp[0], y: sp[1], d: clamp(rp[2] / 0.9, -1, 1) };
    }
  }

  // ---------- 模型 4：螺旋（双螺旋链 + 碱基对横档） ----------
  const HX_R = 0.50, HX_H = 1.12;
  const HX_K = 1.5 * TAU / (2 * HX_H);
  const HX_Y0 = -0.60;
  const HX_DY = (TAU / 5) / HX_K;
  const HX_BASE = STATION_FOCUS - HX_K * (HX_Y0 + HX_H);
  const HX_RUNG_Y = [-0.90, -0.64, -0.38, -0.12, 0.14, 0.40, 0.66, 0.90];
  const HX_TURNS = MODELS.helix.turnRad;
  function drawHelix(cx, cy, S, ax, ay, cMain, cAlt, cThird, solid) {
    const NS = 46;
    const P = (p) => projectU(p, cx, cy, S);
    // 两条链的采样点
    const chain = [[], []];
    for (let s = 0; s < 2; s++) {
      for (let k = 0; k <= NS; k++) {
        const y = -HX_H + (k / NS) * 2 * HX_H;
        const ang = HX_K * (y + HX_H) + HX_BASE + (s ? Math.PI : 0);
        const rp = rotate([HX_R * Math.sin(ang), y, HX_R * Math.cos(ang)], ax, ay);
        const sp = P(rp);
        const depth = clamp((rp[2] + HX_R) / (2 * HX_R), 0, 1);
        const col = s === 0 ? mixRgb(cMain, cAlt, k / NS) : mixRgb(cAlt, cThird, k / NS);
        chain[s].push({ x: sp[0], y: sp[1], z: rp[2], depth: depth, col: col, k: k });
      }
    }
    // 横档
    for (let ri = 0; ri < HX_RUNG_Y.length; ri++) {
      const y = HX_RUNG_Y[ri];
      const ang = HX_K * (y + HX_H) + HX_BASE;
      const a = rotate([HX_R * Math.sin(ang), y, HX_R * Math.cos(ang)], ax, ay);
      const b = rotate([HX_R * Math.sin(ang + Math.PI), y, HX_R * Math.cos(ang + Math.PI)], ax, ay);
      if ((a[2] + b[2]) / 2 < -0.36) continue;
      const pa = P(a), pb = P(b);
      const dk = clamp(((a[2] + b[2]) / 2 + HX_R) / (2 * HX_R), 0, 1);
      const g = ctx.createLinearGradient(pa[0], pa[1], pb[0], pb[1]);
      g.addColorStop(0, rgba(cMain, solid ? 0.55 + 0.35 * dk : 0.2 + 0.42 * dk));
      g.addColorStop(1, rgba(cThird, solid ? 0.55 + 0.35 * dk : 0.2 + 0.42 * dk));
      ctx.strokeStyle = g;
      ctx.lineWidth = solid ? 2.2 : 1.2;
      ctx.lineCap = "round";
      ctx.beginPath(); ctx.moveTo(pa[0], pa[1]); ctx.lineTo(pb[0], pb[1]); ctx.stroke();
      const ra = (solid ? 0.036 : 0.028) * S * (FOCAL / (FOCAL - a[2]));
      const rb = (solid ? 0.036 : 0.028) * S * (FOCAL / (FOCAL - b[2]));
      ctx.fillStyle = rgba(mixRgb(cAlt, [255, 255, 255], 0.3), 0.85);
      ctx.beginPath(); ctx.arc(pa[0], pa[1], ra, 0, TAU); ctx.fill();
      ctx.beginPath(); ctx.arc(pb[0], pb[1], rb, 0, TAU); ctx.fill();
    }
    // 链连线
    ctx.lineWidth = solid ? 2.4 : 1.3;
    for (let s = 0; s < 2; s++) {
      for (let k = 0; k < NS; k++) {
        const a = chain[s][k], b = chain[s][k + 1];
        const dk = (a.depth + b.depth) / 2;
        ctx.strokeStyle = rgba(mixRgb(a.col, b.col, 0.5), solid ? 0.45 + 0.4 * dk : 0.14 + 0.40 * dk);
        ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke();
      }
    }
    // 球珠（按深度从远到近）
    const balls = [];
    for (let s = 0; s < 2; s++) for (let k = 0; k <= NS; k++) balls.push(chain[s][k]);
    balls.sort((a, b) => a.z - b.z);
    for (const b of balls) {
      const kp = FOCAL / (FOCAL - b.z);
      const rr = 0.047 * S * kp;
      const dk = clamp((b.z + HX_R) / (2 * HX_R), 0, 1);
      if (solid) {
        const g = ctx.createRadialGradient(b.x - rr * 0.35, b.y - rr * 0.35, rr * 0.1, b.x, b.y, rr);
        g.addColorStop(0, rgba(mixRgb(b.col, [255, 255, 255], 0.72), 0.97));
        g.addColorStop(0.6, rgba(b.col, 0.95));
        g.addColorStop(1, rgba(mixRgb(b.col, [255, 255, 255], 0.12), 0.95));
        ctx.fillStyle = g;
        ctx.beginPath(); ctx.arc(b.x, b.y, rr, 0, TAU); ctx.fill();
      } else {
        ctx.fillStyle = rgba(mixRgb(b.col, [255, 255, 255], 0.62), 0.30 + 0.34 * dk);
        ctx.beginPath(); ctx.arc(b.x, b.y, rr * 0.88, 0, TAU); ctx.fill();
        ctx.strokeStyle = rgba(b.col, 0.34 + 0.56 * dk);
        ctx.lineWidth = 1.1;
        ctx.stroke();
        ctx.fillStyle = "rgba(255,255,255," + (0.55 + 0.35 * dk).toFixed(3) + ")";
        ctx.beginPath(); ctx.arc(b.x - rr * 0.28, b.y - rr * 0.28, rr * 0.22, 0, TAU); ctx.fill();
      }
    }
    // 站点
    for (let i = 0; i < TOTAL_PAGES; i++) {
      const phi = STATION_FOCUS + i * HX_TURNS;
      const y = HX_Y0 + i * HX_DY;
      const rp = rotate([HX_R * Math.sin(phi), y, HX_R * Math.cos(phi)], ax, ay);
      const sp = P(rp);
      stationPts[i] = { x: sp[0], y: sp[1], d: clamp(rp[2] / HX_R, -1, 1) };
    }
  }

  // ---------- 模型 5：星环（渐变环面） ----------
  const TR_R = 0.72, TR_r = 0.30, TR_TILT = 0.62, TR_NU = 28, TR_NV = 10;
  function drawTorus(cx, cy, S, ax, ay, cMain, cAlt, cThird, solid) {
    const tax = ax + TR_TILT;
    const L = [-0.38, 0.52, 0.76];
    const P = (p) => projectU(p, cx, cy, S);
    const grid = [];
    for (let i = 0; i < TR_NU; i++) {
      const u = (i / TR_NU) * TAU;
      const su = Math.sin(u), cu = Math.cos(u);
      const row = [];
      for (let j = 0; j < TR_NV; j++) {
        const v = (j / TR_NV) * TAU;
        const rad = TR_R + TR_r * Math.cos(v);
        const lp = [rad * su, TR_r * Math.sin(v), rad * cu];
        const rp = rotate(lp, tax, ay);
        const sp = P(rp);
        row.push({ x: sp[0], y: sp[1], z: rp[2] });
      }
      grid.push(row);
    }
    const ringCol = (f) => {
      f = ((f % 1) + 1) % 1;
      return f < 0.5 ? mixRgb(cMain, cAlt, f / 0.5) : mixRgb(cAlt, cThird, (f - 0.5) / 0.5);
    };
    if (solid) {
      const quads = [];
      for (let i = 0; i < TR_NU; i++) {
        const u = (i / TR_NU) * TAU;
        const su = Math.sin(u), cu = Math.cos(u);
        const i2 = (i + 1) % TR_NU;
        for (let j = 0; j < TR_NV; j++) {
          const v = ((j + 0.5) / TR_NV) * TAU;
          const j2 = (j + 1) % TR_NV;
          const n = rotate([Math.cos(v) * su, Math.sin(v), Math.cos(v) * cu], tax, ay);
          const nl = Math.hypot(n[0], n[1], n[2]) || 1;
          if (n[2] / nl <= 0.02) continue;
          const a = grid[i][j], b = grid[i2][j], c = grid[i2][j2], d = grid[i][j2];
          const light = Math.max(0, (n[0] * L[0] + n[1] * L[1] + n[2] * L[2]) / nl);
          quads.push({ p: [[a.x, a.y], [b.x, b.y], [c.x, c.y], [d.x, d.y]], z: (a.z + b.z + c.z + d.z) / 4, light: light, col: ringCol((i + 0.5) / TR_NU) });
        }
      }
      quads.sort((p, q) => p.z - q.z);
      for (const q of quads) {
        const bright = mixRgb(mixRgb(q.col, [255, 255, 255], 0.42), q.col, 1 - q.light * 0.75);
        const shaded = mixRgb(mixRgb(q.col, [35, 48, 80], 0.16), bright, 0.35 + 0.65 * q.light);
        ctx.fillStyle = rgba(mixRgb(shaded, [255, 255, 255], 0.10 + 0.24 * q.light), 0.94);
        polyPath(q.p); ctx.fill();
      }
    } else {
      ctx.lineWidth = 1;
      const seg = (a, b, col, wMul) => {
        const dk = clamp(((a.z + b.z) / 2 + 1.1) / 2.2, 0, 1);
        if (dk < 0.06) return;
        ctx.strokeStyle = rgba(col, 0.11 + 0.58 * dk);
        ctx.lineWidth = (wMul || 1) * (0.8 + 0.7 * dk);
        ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke();
      };
      // 平行圈（v 固定）
      for (let j = 0; j < TR_NV; j++) {
        const col = mixRgb(cAlt, cThird, j / TR_NV);
        for (let i = 0; i < TR_NU; i++) seg(grid[i][j], grid[(i + 1) % TR_NU][j], col, 0.9);
      }
      // 经线剖圈（u 每 2 条画一条）
      for (let i = 0; i < TR_NU; i += 2) {
        const col = ringCol(i / TR_NU);
        for (let j = 0; j < TR_NV; j++) seg(grid[i][j], grid[i][(j + 1) % TR_NV], col, 1.05);
      }
    }
    // 站点（外赤道）
    const rr = TR_R + TR_r;
    for (let i = 0; i < TOTAL_PAGES; i++) {
      const phi = STATION_FOCUS + i * MODELS.torus.turnRad;
      const rp = rotate([rr * Math.sin(phi), 0, rr * Math.cos(phi)], tax, ay);
      const sp = P(rp);
      stationPts[i] = { x: sp[0], y: sp[1], d: clamp(rp[2] / rr, -1, 1) };
    }
  }

  // ---------- 模型 6：太阳系（太阳 + 五颗行星的真实运动，每页 = 一颗行星） ----------
  const SOL_TILT = 0.40;                               // 黄道面倾角：俯视一点，轨道才看得出是椭圆
  const SOL_SUN_R = 0.27;
  const SOL_ORB = [0.58, 0.80, 1.02, 1.24, 1.50];      // 五条轨道的半长轴
  const SOL_INC = [0.07, -0.04, 0.025, -0.075, 0.05];  // 各轨道倾角（绕 x 轴）
  const SOL_EC = [0.12, 0.02, 0.045, 0.085, 0.055];    // 偏心率：轨道是椭圆，太阳在焦点上
  const SOL_PR = [0.055, 0.072, 0.080, 0.062, 0.112];  // 行星半径（第 5 颗是带环的土星）
  const SOL_MASS = [0.05, 0.12, 0.14, 0.08, 0.30];     // 相对质量（仅用于太阳绕质心的轻微摆动）
  const SOL_SPIN = [0.95, 0.45, 1.55, 1.05, 0.95];     // 行星自转角速度（t 单位）
  const SOL_WARM = [246, 178, 82], SOL_WARM_HI = [255, 246, 218], SOL_WARM_LO = [226, 122, 54];
  // 公转周期（真实秒）：地球 32s，其余按开普勒第三定律 P ∝ r^1.5 推得（内圈快、外圈慢）
  const SOL_PERIOD = SOL_ORB.map((r) => 32 * Math.pow(r / 1.02, 1.5));
  // t 单位角速度：state.t 每帧 +0.008，60fps 下 1 秒 = 0.48 个 t 单位
  const SOL_OMEGA = SOL_PERIOD.map((P) => TAU / (P * 0.48));
  const SOL_BELT = [];
  (function buildBelt() {
    let seed = 20261231;
    function rnd() { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; }
    for (let i = 0; i < 84; i++) {
      const r = 1.325 + rnd() * 0.10;
      SOL_BELT.push({
        r: r, a: rnd() * TAU, y: (rnd() - 0.5) * 0.05, s: 0.6 + rnd() * 0.8,
        w: SOL_OMEGA[2] * Math.pow(1.02 / r, 1.5)        // 小行星带也按开普勒定律绕转
      });
    }
  })();
  // 太阳黑子 / 光斑 与 行星表面纹斑（固定种子，随自转经度移动）
  const SOL_SPOTS = [], SOL_MARKS = [];
  (function buildSolarMarks() {
    let seed = 20270101;
    function rnd() { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; }
    for (let i = 0; i < 9; i++) {
      SOL_SPOTS.push({ lat: (rnd() - 0.5) * 1.15, lon: rnd() * TAU, size: 0.055 + rnd() * 0.085, dark: i % 3 !== 0, a: 0.35 + rnd() * 0.35 });
    }
    for (let p = 0; p < TOTAL_PAGES; p++) {
      const arr = [];
      const n = p === 2 ? 5 : 3;
      for (let k = 0; k < n; k++) {
        arr.push({ lat: (rnd() - 0.5) * 1.15, lon: rnd() * TAU, size: (p === 2 ? 0.24 : 0.19) + rnd() * 0.18, light: rnd() > 0.5 });
      }
      SOL_MARKS.push(arr);
    }
  })();
  // 开普勒轨道：返回轨道面坐标 (xo, zo)、向径、以及轨道面内的方位角 ang（x = r sin ang, z = r cos ang）
  function solOrbit(i, T) {
    const r = SOL_ORB[i], e = SOL_EC[i];
    const M = STATION_FOCUS + i * MODELS.solar.turnRad - Math.PI / 2 + SOL_OMEGA[i] * T;
    let E = M;
    for (let k = 0; k < 3; k++) E -= (E - e * Math.sin(E) - M) / (1 - e * Math.cos(E));
    const xo = r * (Math.cos(E) - e);                 // 太阳（焦点）在原点，椭圆中心在 (-r·e, 0)
    const zo = -r * Math.sqrt(1 - e * e) * Math.sin(E);
    return { E: E, xo: xo, zo: zo, ang: Math.atan2(xo, zo), rad: Math.hypot(xo, zo) };
  }
  // 轨道面坐标 → 按轨道倾角绕 x 轴抬起 → 随模型整体旋转
  function solPoint(xo, yp, zo, inc, aX, ay) {
    const ci = Math.cos(inc), si = Math.sin(inc);
    return rotate([xo, yp * ci - zo * si, yp * si + zo * ci], aX, ay);
  }
  function drawSolar(cx, cy, S, ax, ay, cMain, cAlt, cThird, solid) {
    const aX = ax + SOL_TILT;
    const spinT = reduceMotion ? 0 : state.t;
    const od = state.overdrive;
    const baseA = ctx.globalAlpha;
    const P = (p) => projectU(p, cx, cy, S, FOCAL);
    const warm = od ? [150, 150, 156] : SOL_WARM;
    const warmHi = od ? [232, 232, 236] : SOL_WARM_HI;
    const warmLo = od ? [96, 96, 102] : SOL_WARM_LO;
    const plCol = [
      mixRgb(cMain, [255, 255, 255], 0.22),
      mixRgb(cAlt, [255, 255, 255], 0.30),
      cMain,
      cThird,
      mixRgb(cAlt, cThird, 0.45)
    ];
    const ringCol = [cThird, cAlt, cMain, cThird, cAlt];

    // 0) 每颗行星的真实轨道位置（开普勒方程，时间驱动）+ 太阳绕质心的轻微摆动
    //    trk：相机跟随当前页行星时，整个轨道系在轨道面内反向转过的角度
    const trk = reduceMotion ? 0 : state.solarTrack;
    const tc = Math.cos(trk), ts = Math.sin(trk);
    const orbs = [];
    for (let i = 0; i < TOTAL_PAGES; i++) {
      const o = solOrbit(i, spinT);
      const xo = o.xo * tc + o.zo * ts;
      const zo = -o.xo * ts + o.zo * tc;
      orbs.push({ E: o.E, xo: xo, zo: zo, ang: o.ang + trk, rad: o.rad });
    }
    let baryX = 0, baryZ = 0;
    for (let i = 0; i < TOTAL_PAGES; i++) {
      baryX -= SOL_MASS[i] * orbs[i].xo;
      baryZ -= SOL_MASS[i] * orbs[i].zo;
    }
    baryX *= 0.025; baryZ *= 0.025;
    const sunRp = solPoint(baryX, 0, baryZ, 0, aX, ay);
    const sunSp = P(sunRp);
    const sunX = sunSp[0], sunY = sunSp[1];
    const sunR = SOL_SUN_R * S * (FOCAL / (FOCAL - sunRp[2]));

    // 1) 轨道环（真实椭圆，太阳位于焦点；逐段按深度淡出，前后半圈有明暗差）
    const SEG = 96;
    for (let i = 0; i < TOTAL_PAGES; i++) {
      const r = SOL_ORB[i], e = SOL_EC[i], inc = SOL_INC[i];
      const bq = r * Math.sqrt(1 - e * e);
      let px = 0, py = 0, pz = 0, has = false;
      for (let k = 0; k <= SEG; k++) {
        const E = (k / SEG) * TAU;
        const ox = r * (Math.cos(E) - e), oz = -bq * Math.sin(E);
        const rp = solPoint(ox * tc + oz * ts, 0, -ox * ts + oz * tc, inc, aX, ay);
        const sp = P(rp);
        if (has) {
          const dk = clamp(((rp[2] + pz) / 2 + r) / (2 * r), 0, 1);
          ctx.strokeStyle = rgba(ringCol[i], (solid ? 0.13 : 0.10) + (solid ? 0.27 : 0.34) * dk);
          ctx.lineWidth = solid ? 1.1 : 1;
          ctx.beginPath(); ctx.moveTo(px, py); ctx.lineTo(sp[0], sp[1]); ctx.stroke();
        }
        px = sp[0]; py = sp[1]; pz = rp[2]; has = true;
      }
    }

    // 2) 所有可绘制元素（行星 / 卫星 / 土星环 / 小行星带 / 太阳）按深度排序，远 → 近
    const items = [];
    let earthRp = null;
    for (let i = 0; i < TOTAL_PAGES; i++) {
      const o = orbs[i], inc = SOL_INC[i];
      const rp = solPoint(o.xo, 0, o.zo, inc, aX, ay);
      const sp = P(rp);
      stationPts[i] = { x: sp[0], y: sp[1], d: clamp(rp[2] / o.rad, -1, 1) };
      items.push({ type: "planet", i: i, x: sp[0], y: sp[1], z: rp[2], k: FOCAL / (FOCAL - rp[2]), r: SOL_PR[i], col: plCol[i] });
      if (i === 2) earthRp = rp;
      if (i === 4) {
        // 土星环：在行星本地坐标里绕 x 轴倾斜，再跟随整体旋转；按段拆开参与深度排序
        const ringR0 = SOL_PR[i] * 1.70, ringR1 = SOL_PR[i] * 2.38, tilt = 0.62, NSEG = 44;
        let pIn = null, pOut = null, pz2 = 0;
        for (let k = 0; k <= NSEG; k++) {
          const u = (k / NSEG) * TAU;
          const mk = (rr) => {
            const rq = rotate(rotate([rr * Math.sin(u), 0, rr * Math.cos(u)], tilt, 0), aX, ay);
            const q = [rp[0] + rq[0], rp[1] + rq[1], rp[2] + rq[2]];
            return { sp: P(q), z: q[2] };
          };
          const a = mk(ringR0), b = mk(ringR1);
          if (k > 0) {
            items.push({
              type: "ringseg",
              pts: [[pIn[0], pIn[1]], [pOut[0], pOut[1]], [b.sp[0], b.sp[1]], [a.sp[0], a.sp[1]]],
              z: (pz2 + a.z) / 2,
              col: mixRgb(plCol[i], [255, 255, 255], 0.52)
            });
          }
          pIn = a.sp; pOut = b.sp; pz2 = a.z;
        }
      }
    }
    // 地球的卫星：绕地球公转（带一点轨道倾角）
    if (earthRp) {
      const ma = spinT * 2.1 + 0.8, mr = 0.21;
      const mp = [earthRp[0] + Math.cos(ma) * mr, earthRp[1] + Math.sin(ma) * mr * 0.35, earthRp[2] + Math.sin(ma) * mr * 0.9];
      const sp = P(mp);
      items.push({ type: "moon", x: sp[0], y: sp[1], z: mp[2], k: FOCAL / (FOCAL - mp[2]), r: 0.021, col: mixRgb(cMain, [255, 255, 255], 0.55) });
    }
    // 小行星带：火星与土星之间，按各自轨道速度绕太阳公转
    for (let i = 0; i < SOL_BELT.length; i++) {
      const b = SOL_BELT[i];
      const ang = b.a + spinT * b.w + trk;
      const rp = rotate([Math.sin(ang) * b.r, b.y, Math.cos(ang) * b.r], aX, ay);
      const sp = P(rp);
      items.push({ type: "dot", x: sp[0], y: sp[1], z: rp[2], k: FOCAL / (FOCAL - rp[2]), r: 0.009 * b.s, col: mixRgb(cMain, cAlt, 0.5) });
    }
    items.push({ type: "sun", x: sunX, y: sunY, z: sunRp[2] });
    items.sort((a, b) => a.z - b.z);

    const drawPlanet = (it) => {
      const rr = it.r * S * it.k;
      const dk = clamp((it.z + 1.5) / 3.0, 0, 1);
      ctx.globalAlpha = baseA * (0.22 + 0.30 * dk);
      const halo = rr * 3.4;
      ctx.drawImage(glowSprite(quantRgb(it.col)), it.x - halo / 2, it.y - halo / 2, halo, halo);
      ctx.globalAlpha = baseA;
      if (solid) {
        const g = ctx.createRadialGradient(it.x - rr * 0.36, it.y - rr * 0.38, rr * 0.05, it.x, it.y, rr * 1.02);
        g.addColorStop(0, rgba(mixRgb(it.col, [255, 255, 255], 0.80), 0.99));
        g.addColorStop(0.42, rgba(mixRgb(it.col, [255, 255, 255], 0.16), 0.98));
        g.addColorStop(0.84, rgba(it.col, 0.97));
        g.addColorStop(1, rgba(mixRgb(it.col, [28, 36, 62], 0.40), 0.96));
        ctx.fillStyle = g;
        ctx.beginPath(); ctx.arc(it.x, it.y, rr, 0, TAU); ctx.fill();
        // 自转：表面纹斑随经度从一侧转到另一侧（裁剪在球面内）
        if (!reduceMotion) {
          ctx.save();
          ctx.beginPath(); ctx.arc(it.x, it.y, rr * 0.985, 0, TAU); ctx.clip();
          const marks = SOL_MARKS[it.i];
          const spin = spinT * SOL_SPIN[it.i];
          for (let m = 0; m < marks.length; m++) {
            const mk = marks[m];
            const lon = mk.lon + spin;
            const cl = Math.cos(mk.lat), sl = Math.sin(mk.lat);
            const front = cl * Math.cos(lon);
            if (front <= 0.04) continue;
            const fx = it.x + Math.sin(lon) * cl * rr;
            const fy = it.y - sl * rr;
            const ms = mk.size * rr * (0.55 + 0.45 * front);
            const g2 = ctx.createRadialGradient(fx, fy, 0, fx, fy, ms);
            if (mk.light) {
              g2.addColorStop(0, "rgba(255,255,255," + (0.34 * front).toFixed(3) + ")");
              g2.addColorStop(1, "rgba(255,255,255,0)");
            } else {
              g2.addColorStop(0, rgba(mixRgb(it.col, [20, 26, 44], 0.62), 0.46 * front));
              g2.addColorStop(1, rgba(mixRgb(it.col, [20, 26, 44], 0.62), 0));
            }
            ctx.fillStyle = g2;
            ctx.beginPath(); ctx.arc(fx, fy, ms, 0, TAU); ctx.fill();
          }
          ctx.restore();
          ctx.globalAlpha = baseA;
        }
        ctx.strokeStyle = rgba(mixRgb(it.col, [255, 255, 255], 0.55), 0.28 + 0.30 * dk);
        ctx.lineWidth = 1;
        ctx.beginPath(); ctx.arc(it.x, it.y, rr, 0, TAU); ctx.stroke();
      } else {
        ctx.fillStyle = rgba(mixRgb(it.col, [255, 255, 255], 0.66), 0.26 + 0.34 * dk);
        ctx.beginPath(); ctx.arc(it.x, it.y, rr * 0.9, 0, TAU); ctx.fill();
        ctx.strokeStyle = rgba(it.col, 0.36 + 0.54 * dk);
        ctx.lineWidth = 1.15;
        ctx.beginPath(); ctx.arc(it.x, it.y, rr * 0.9, 0, TAU); ctx.stroke();
        ctx.fillStyle = "rgba(255,255,255," + (0.5 + 0.4 * dk).toFixed(3) + ")";
        ctx.beginPath(); ctx.arc(it.x - rr * 0.28, it.y - rr * 0.28, Math.max(1, rr * 0.2), 0, TAU); ctx.fill();
      }
    };

    for (let idx = 0; idx < items.length; idx++) {
      const it = items[idx];
      ctx.globalAlpha = baseA;
      if (it.type === "planet") {
        drawPlanet(it);
      } else if (it.type === "moon") {
        const rr = Math.max(1.6, it.r * S * it.k);
        const dk = clamp((it.z + 1.5) / 3.0, 0, 1);
        if (solid) {
          const g = ctx.createRadialGradient(it.x - rr * 0.35, it.y - rr * 0.35, rr * 0.08, it.x, it.y, rr * 1.05);
          g.addColorStop(0, "rgba(255,255,255,0.98)");
          g.addColorStop(0.6, rgba(it.col, 0.95));
          g.addColorStop(1, rgba(mixRgb(it.col, [30, 40, 70], 0.35), 0.95));
          ctx.fillStyle = g;
          ctx.beginPath(); ctx.arc(it.x, it.y, rr, 0, TAU); ctx.fill();
        } else {
          ctx.fillStyle = rgba(mixRgb(it.col, [255, 255, 255], 0.5), 0.3 + 0.4 * dk);
          ctx.beginPath(); ctx.arc(it.x, it.y, rr, 0, TAU); ctx.fill();
          ctx.strokeStyle = rgba(it.col, 0.4 + 0.5 * dk);
          ctx.lineWidth = 1;
          ctx.beginPath(); ctx.arc(it.x, it.y, rr, 0, TAU); ctx.stroke();
        }
      } else if (it.type === "ringseg") {
        const dk = clamp((it.z + 1.6) / 3.2, 0, 1);
        if (solid) {
          ctx.fillStyle = rgba(it.col, 0.15 + 0.44 * dk);
          polyPath(it.pts); ctx.fill();
        } else {
          ctx.strokeStyle = rgba(it.col, 0.18 + 0.60 * dk);
          ctx.lineWidth = 0.9 + 0.6 * dk;
          ctx.beginPath();
          ctx.moveTo(it.pts[0][0], it.pts[0][1]); ctx.lineTo(it.pts[3][0], it.pts[3][1]);
          ctx.moveTo(it.pts[1][0], it.pts[1][1]); ctx.lineTo(it.pts[2][0], it.pts[2][1]);
          ctx.stroke();
        }
      } else if (it.type === "dot") {
        const dk = clamp((it.z + 1.5) / 3.0, 0, 1);
        ctx.fillStyle = rgba(it.col, 0.14 + 0.46 * dk);
        ctx.beginPath(); ctx.arc(it.x, it.y, Math.max(0.6, it.r * S * it.k), 0, TAU); ctx.fill();
      } else if (it.type === "sun") {
        const rr = sunR;
        const sunSpin = spinT * 0.85;
        const pulse = reduceMotion ? 0.5 : 0.5 + 0.5 * Math.sin(state.t * 1.1);
        // 日冕射线：随太阳自转缓慢旋转，长短交替、各自呼吸
        ctx.save();
        ctx.translate(sunX, sunY);
        for (let k = 0; k < 16; k++) {
          const a0 = (k / 16) * TAU + sunSpin * 0.22;
          const flick = reduceMotion ? 0.6 : 0.55 + 0.45 * Math.sin(state.t * (0.8 + (k % 5) * 0.17) + k * 1.7);
          const len = rr * (1.32 + (k % 2 ? 0.20 : 0.46) * flick);
          const wid = rr * (k % 2 ? 0.10 : 0.06);
          const c = Math.cos(a0), s = Math.sin(a0);
          const gx = ctx.createLinearGradient(c * rr * 0.94, s * rr * 0.94, c * len, s * len);
          gx.addColorStop(0, rgba(warmHi, (solid ? 0.42 : 0.30) * (0.45 + 0.55 * flick)));
          gx.addColorStop(0.55, rgba(warm, (solid ? 0.20 : 0.16) * (0.35 + 0.65 * flick)));
          gx.addColorStop(1, rgba(warm, 0));
          ctx.fillStyle = gx;
          ctx.beginPath();
          ctx.moveTo(c * rr * 0.90 - s * wid, s * rr * 0.90 + c * wid);
          ctx.lineTo(c * len, s * len);
          ctx.lineTo(c * rr * 0.90 + s * wid, s * rr * 0.90 - c * wid);
          ctx.closePath(); ctx.fill();
        }
        ctx.restore();
        // 光晕
        const glowR = rr * (3.5 + pulse * 0.4);
        const gr = ctx.createRadialGradient(sunX, sunY, rr * 0.45, sunX, sunY, glowR);
        gr.addColorStop(0, rgba(warm, 0.40 + 0.10 * pulse));
        gr.addColorStop(0.36, rgba(warm, 0.15 + 0.05 * pulse));
        gr.addColorStop(1, rgba(warm, 0));
        ctx.fillStyle = gr;
        ctx.beginPath(); ctx.arc(sunX, sunY, glowR, 0, TAU); ctx.fill();
        if (solid) {
          const g = ctx.createRadialGradient(sunX - rr * 0.30, sunY - rr * 0.34, rr * 0.05, sunX, sunY, rr * 1.02);
          g.addColorStop(0, rgba(warmHi, 0.99));
          g.addColorStop(0.42, rgba(warm, 0.99));
          g.addColorStop(0.86, rgba(warmLo, 0.98));
          g.addColorStop(1, rgba(mixRgb(warmLo, [110, 56, 30], 0.35), 0.96));
          ctx.fillStyle = g;
          ctx.beginPath(); ctx.arc(sunX, sunY, rr, 0, TAU); ctx.fill();
          // 太阳自转：黑子（暗）与光斑（亮）随经度转动，转到背面就消失
          ctx.save();
          ctx.beginPath(); ctx.arc(sunX, sunY, rr * 0.98, 0, TAU); ctx.clip();
          for (let si = 0; si < SOL_SPOTS.length; si++) {
            const sp0 = SOL_SPOTS[si];
            const lon = sp0.lon + sunSpin;
            const cl = Math.cos(sp0.lat), sl = Math.sin(sp0.lat);
            const front = cl * Math.cos(lon);
            if (front <= 0.05) continue;
            const fx = sunX + Math.sin(lon) * cl * rr;
            const fy = sunY - sl * rr;
            const sz = sp0.size * rr * (0.40 + 0.60 * front);
            const g2 = ctx.createRadialGradient(fx, fy, 0, fx, fy, sz);
            if (sp0.dark) {
              g2.addColorStop(0, rgba(mixRgb(warmLo, [118, 54, 26], 0.62), 0.62 * sp0.a * front));
              g2.addColorStop(1, rgba(mixRgb(warmLo, [118, 54, 26], 0.62), 0));
            } else {
              g2.addColorStop(0, rgba(warmHi, 0.58 * sp0.a * front));
              g2.addColorStop(1, rgba(warmHi, 0));
            }
            ctx.fillStyle = g2;
            ctx.beginPath(); ctx.arc(fx, fy, sz, 0, TAU); ctx.fill();
          }
          ctx.restore();
          ctx.globalAlpha = baseA;
          ctx.strokeStyle = rgba(warmHi, 0.26); ctx.lineWidth = 1.1;
          ctx.beginPath(); ctx.arc(sunX, sunY, rr, 0, TAU); ctx.stroke();
        } else {
          // 线框太阳：随自转旋转的经纬网格球 + 表面黑子环 + 核心柔光
          const unit = (p) => {
            const kz = FOCAL / (FOCAL - p[2] * SOL_SUN_R);
            return [sunX + p[0] * SOL_SUN_R * S * kz, sunY - p[1] * SOL_SUN_R * S * kz, p[2]];
          };
          const line = (pts) => {
            for (let k = 0; k < pts.length - 1; k++) {
              const a = pts[k], b = pts[k + 1];
              const dk = clamp(((a[2] + b[2]) / 2 + 1) / 2, 0, 1);
              ctx.strokeStyle = rgba(mixRgb(warm, warmHi, 0.25 + 0.4 * dk), 0.12 + 0.62 * dk);
              ctx.lineWidth = 0.8 + 0.7 * dk;
              ctx.beginPath(); ctx.moveTo(a[0], a[1]); ctx.lineTo(b[0], b[1]); ctx.stroke();
            }
          };
          for (let li = -1; li <= 1; li++) {
            const lat = li * 0.60, cl = Math.cos(lat), sl = Math.sin(lat);
            const pts = [];
            for (let k = 0; k <= 30; k++) {
              const th = (k / 30) * TAU;
              const rp = rotate([cl * Math.sin(th), sl, cl * Math.cos(th)], aX, ay);
              const sp = unit(rp);
              pts.push([sp[0], sp[1], rp[2]]);
            }
            line(pts);
          }
          for (let mi = 0; mi < 3; mi++) {
            const lon = (mi / 3) * Math.PI + sunSpin;      // 经线随太阳自转
            const pts = [];
            for (let k = 0; k <= 30; k++) {
              const th = (k / 30) * TAU;
              const rp = rotate([Math.cos(th) * Math.sin(lon), Math.sin(th), Math.cos(th) * Math.cos(lon)], aX, ay);
              const sp = unit(rp);
              pts.push([sp[0], sp[1], rp[2]]);
            }
            line(pts);
          }
          for (let si = 0; si < SOL_SPOTS.length; si++) {
            const sp0 = SOL_SPOTS[si];
            const lon = sp0.lon + sunSpin;
            const cl = Math.cos(sp0.lat), sl = Math.sin(sp0.lat);
            const front = cl * Math.cos(lon);
            if (front <= 0.18) continue;
            const fx = sunX + Math.sin(lon) * cl * rr;
            const fy = sunY - sl * rr;
            const sz = sp0.size * rr * (0.45 + 0.55 * front);
            ctx.strokeStyle = rgba(sp0.dark ? warmLo : warmHi, (sp0.dark ? 0.62 : 0.55) * front);
            ctx.lineWidth = 1;
            ctx.beginPath(); ctx.arc(fx, fy, sz, 0, TAU); ctx.stroke();
          }
          const cg = ctx.createRadialGradient(sunX, sunY, 0, sunX, sunY, rr * 0.95);
          cg.addColorStop(0, rgba(warmHi, 0.88));
          cg.addColorStop(0.45, rgba(warm, 0.36));
          cg.addColorStop(1, rgba(warm, 0));
          ctx.fillStyle = cg;
          ctx.beginPath(); ctx.arc(sunX, sunY, rr * 0.95, 0, TAU); ctx.fill();
        }
      }
    }
    ctx.globalAlpha = baseA;
  }

  // ---------- 翻页 UI 同步 ----------
  function setUIPage(idx) {
    idx = clampPage(idx);
    if (state.uiPage === idx) return;
    const first = state.uiPage === -1;
    state.uiPage = idx;
    if (!first) state.curveBorn = performance.now();
    pageEls.forEach((el, i) => el.classList.toggle("is-live", i === idx));
    if (pageNumEl) pageNumEl.textContent = String(idx + 1).padStart(2, "0");
    navLinks.forEach((b) => b.classList.toggle("active", Number(b.dataset.page) === idx));
    pagerItems.forEach((b) => b.classList.toggle("active", Number(b.dataset.page) === idx));
    try {
      const hash = idx === 0 ? "" : "#" + PAGES[idx];
      history.replaceState(null, "", window.location.pathname + window.location.search + hash);
    } catch (_) {}
  }
  function goTo(p) {
    state.target = clampPage(Math.round(p));
    setUIPage(state.target);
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

  // ---------- 文字锚点（连线终点） ----------
  function pageOffset(i, turn, reveal) {
    const d = i - turn;
    const ad = Math.min(1, Math.abs(d));
    const slide = isMobile() ? 34 : 72;
    return [d * slide - (1 - reveal) * (isMobile() ? 0 : 26) * (1 - ad), d * 10];
  }
  function measureAnchors() {
    if (!pageEls.length || !W) return;
    // 用 offset 读取不受页面转场 transform 影响的静态布局位置
    const headerH = headerEl ? headerEl.offsetHeight : 56;
    anchorBase = pageEls.map((el) => {
      const b = el.querySelector(".page-body");
      if (!b) return { x: W * 0.5, y: H * 0.5 };
      const left = b.offsetLeft, top = b.offsetTop + headerH;
      const bw = b.offsetWidth, bh = b.offsetHeight;
      if (isMobile()) return { x: left + bw * 0.5, y: top - 14 };
      return { x: left + bw + 14, y: top + bh * 0.5 };
    });
  }
  function anchorAt(i, turn, reveal) {
    const b = anchorBase[i];
    if (!b) return { x: W * 0.5, y: H * 0.5 };
    const off = pageOffset(i, turn, reveal);
    return { x: b.x + off[0], y: b.y + off[1] };
  }

  // ---------- 站点绘制 ----------
  function drawStations(f) {
    const active = clampPage(Math.round(f.turn));
    const ink = f.od ? [22, 24, 30] : palette().overdrive;
    const mono = "ui-monospace, SFMono-Regular, Menlo, Consolas, monospace";
    for (let i = 0; i < TOTAL_PAGES; i++) {
      const s = stationPts[i];
      if (!s) continue;
      const isAct = i === active;
      const front = clamp((s.d + 0.75) / 1.5, 0, 1);
      if (!isAct && s.d < -0.55) continue; // 背面站点隐藏
      const hl = isAct ? f.pageFade : 1;   // 激活高亮随页面转场淡出（换站点时不突兀）
      const vis = isAct ? 0.3 + 0.7 * hl : 0.28 + 0.52 * front;
      const col = mixRgb(f.cMain, f.cThird, i / (TOTAL_PAGES - 1));
      ctx.save();
      ctx.globalAlpha = f.stAlpha;
      if (isAct) {
        ctx.globalAlpha = f.stAlpha * hl;
        const halo = ctx.createRadialGradient(s.x, s.y, 0, s.x, s.y, 28);
        halo.addColorStop(0, rgba(f.cMain, 0.30));
        halo.addColorStop(0.5, rgba(f.cAlt, 0.12));
        halo.addColorStop(1, rgba(f.cAlt, 0));
        ctx.fillStyle = halo;
        ctx.beginPath(); ctx.arc(s.x, s.y, 28, 0, TAU); ctx.fill();
        ctx.globalAlpha = f.stAlpha;
      }
      // 圆点
      ctx.fillStyle = rgba(col, 0.92 * vis);
      ctx.beginPath(); ctx.arc(s.x, s.y, isAct ? 4 : 2.4, 0, TAU); ctx.fill();
      ctx.fillStyle = "rgba(255,255,255," + (0.94 * vis).toFixed(3) + ")";
      ctx.beginPath(); ctx.arc(s.x, s.y, isAct ? 1.6 : 0.9, 0, TAU); ctx.fill();
      if (isAct) {
        ctx.globalAlpha = f.stAlpha * hl;
        const pr = 10.5 + Math.sin(f.t * 2.2) * 0.9;
        const g = ctx.createLinearGradient(s.x - pr, s.y - pr, s.x + pr, s.y + pr);
        g.addColorStop(0, rgba(f.cMain, 0.92));
        g.addColorStop(0.5, rgba(f.cAlt, 0.92));
        g.addColorStop(1, rgba(f.cThird, 0.92));
        ctx.strokeStyle = g; ctx.lineWidth = 1.6;
        ctx.beginPath(); ctx.arc(s.x, s.y, pr, 0, TAU); ctx.stroke();
        ctx.strokeStyle = rgba(f.cAlt, 0.24); ctx.lineWidth = 1;
        ctx.beginPath(); ctx.arc(s.x, s.y, pr + 5, 0, TAU); ctx.stroke();
        ctx.globalAlpha = f.stAlpha;
      }
      // 编号
      const dx = s.x - f.cx, dy = s.y - f.cy;
      const dl = Math.hypot(dx, dy) || 1;
      const off = isAct ? 21 : 13;
      const lx = s.x + (dx / dl) * off, ly = s.y + (dy / dl) * off;
      const label = "0" + (i + 1);
      ctx.font = (isAct ? "700 11px " : "600 9.5px ") + mono;
      ctx.textAlign = "center"; ctx.textBaseline = "middle";
      ctx.lineJoin = "round";
      ctx.lineWidth = 3.2;
      ctx.strokeStyle = "rgba(255,255,255," + (0.86 * (isAct ? hl : 0.5 + 0.5 * front)).toFixed(3) + ")";
      ctx.strokeText(label, lx, ly);
      ctx.fillStyle = rgba(isAct ? mixRgb(col, ink, 0.35) : ink, isAct ? 0.92 * hl : 0.34 + 0.4 * front);
      ctx.fillText(label, lx, ly);
      ctx.restore();
    }
  }

  // ---------- 站点 → 文字的渐变丝线（绸带 + 流动光点 + 随速度弯曲） ----------
  function drawConnector(f) {
    if (f.grow <= 0.004) return;
    const turn = clamp(f.turn, 0, TOTAL_PAGES - 1);
    // 丝线始终从“当前激活站点”出发、连到“当前页文字”；翻页途中（两页交界）整体淡出再淡入
    const act = clampPage(Math.round(turn));
    const st = stationPts[act];
    if (!st) return;
    const sx = st.x, sy = st.y;
    const an = anchorAt(act, turn, f.reveal);
    const ax = an.x, ay = an.y;
    const dx = ax - sx, dy = ay - sy;
    const dist = Math.hypot(dx, dy);
    if (dist < 6) return;
    const mob = isMobile();
    let c1x, c1y, c2x, c2y;
    const L = Math.min(dist * 0.52, mob ? 120 : 230);
    if (mob) {
      c1x = sx + state.curveBow * 0.5; c1y = sy + dy * 0.46;
      c2x = ax - state.curveBow * 0.35; c2y = ay - dy * 0.44;
    } else {
      // 起点沿“模型中心 → 站点”的径向出射，再弯向文字；终点从下方微微上扬切入
      const rl = Math.hypot(sx - f.cx, sy - f.cy) || 1;
      const rx = (sx - f.cx) / rl, ry = (sy - f.cy) / rl;
      const ux = dx / dist, uy = dy / dist;
      let tx0 = rx * 0.55 + ux * 0.45, ty0 = ry * 0.55 + uy * 0.45;
      const tl = Math.hypot(tx0, ty0) || 1;
      tx0 /= tl; ty0 /= tl;
      c1x = sx + tx0 * L * 0.85; c1y = sy + ty0 * L * 0.85;
      c2x = ax - L * 0.60; c2y = ay + Math.min(44, dist * 0.24);
    }
    // 弹性弯曲：把控制点沿弦的法向推开，整条曲线像弓一样平滑弯过去（而不是把采样点硬推）
    const bow = state.curveBow * (mob ? 0.45 : 1);
    const perpX = -dy / dist, perpY = dx / dist;
    c1x += perpX * bow; c1y += perpY * bow;
    c2x += perpX * bow * 0.8; c2y += perpY * bow * 0.8;

    const grow = clamp(f.grow, 0.02, 1);
    const N = mob ? 28 : 46;
    const pts = [];
    for (let k = 0; k <= N; k++) {
      const u = (k / N) * grow, v = 1 - u;
      pts.push([
        v * v * v * sx + 3 * v * v * u * c1x + 3 * v * u * u * c2x + u * u * u * ax,
        v * v * v * sy + 3 * v * v * u * c1y + 3 * v * u * u * c2y + u * u * u * ay,
        u
      ]);
    }
    // 先按未扰动的基准曲线求法向，再叠加一层很轻的呼吸波纹（待机时像丝线在空气里微动）
    const normals = [];
    for (let k = 0; k <= N; k++) {
      const a = pts[Math.max(0, k - 1)], b = pts[Math.min(N, k + 1)];
      let nx = -(b[1] - a[1]), ny = b[0] - a[0];
      const nl = Math.hypot(nx, ny) || 1;
      normals.push([nx / nl, ny / nl]);
    }
    const idle = reduceMotion ? 0 : Math.sin(f.t * 0.85) * 1.5 + Math.sin(f.t * 1.9 + 1.1) * 0.7 + Math.abs(bow) * 0.03;
    for (let k = 0; k <= N; k++) {
      const u = pts[k][2];
      const un = clamp(u / grow, 0, 1);
      const env = Math.pow(Math.sin(Math.PI * un), 1.15);
      const wob = env * (idle + Math.sin(Math.PI * 2 * u + f.t * 0.7) * 1.1);
      pts[k][0] += normals[k][0] * wob;
      pts[k][1] += normals[k][1] * wob;
    }
    const line = pts.map((q) => [q[0], q[1]]);
    const grad = ctx.createLinearGradient(line[0][0], line[0][1], line[N][0], line[N][1]);
    grad.addColorStop(0, rgba(mixRgb(f.cMain, f.cAlt, 0.2), 0.92));
    grad.addColorStop(0.48, rgba(f.cAlt, 0.95));
    grad.addColorStop(1, rgba(f.cThird, 0.92));

    ctx.save();
    ctx.globalAlpha = f.alpha;
    ctx.lineCap = "round"; ctx.lineJoin = "round";

    // 柔光底
    tracePath(line);
    ctx.strokeStyle = rgba(f.cAlt, 0.055); ctx.lineWidth = 13; ctx.stroke();
    ctx.strokeStyle = rgba(f.cAlt, 0.07); ctx.lineWidth = 5.5; ctx.stroke();

    // 渐变绸带：两端收细，中段饱满
    const left = [], right = [];
    for (let k = 0; k <= N; k++) {
      const u = pts[k][2];
      const un = clamp(u / grow, 0, 1);
      const prof = Math.pow(Math.sin(Math.PI * un), 0.72);
      const tailIn = Math.min(1, 0.40 + un / 0.07);
      const tailOut = Math.min(1, 0.30 + (1 - un) / 0.06);
      const hw = (0.35 + 1.55 * prof) * tailIn * tailOut;
      left.push([pts[k][0] + normals[k][0] * hw, pts[k][1] + normals[k][1] * hw]);
      right.push([pts[k][0] - normals[k][0] * hw, pts[k][1] - normals[k][1] * hw]);
    }
    ctx.beginPath();
    for (let k = 0; k <= N; k++) k ? ctx.lineTo(left[k][0], left[k][1]) : ctx.moveTo(left[0][0], left[0][1]);
    for (let k = N; k >= 0; k--) ctx.lineTo(right[k][0], right[k][1]);
    ctx.closePath();
    ctx.fillStyle = grad;
    ctx.fill();
    // 中心高光丝线
    tracePath(line);
    ctx.strokeStyle = "rgba(255,255,255,0.42)";
    ctx.lineWidth = 0.85;
    ctx.stroke();

    // 沿线流动的光点
    if (grow > 0.22) {
      for (let k = 0; k < 3; k++) {
        const u = ((f.t * 0.16 + k / 3) % 1) * grow;
        if (u <= 0.04 || u >= grow - 0.03) continue;
        const fi = (u / grow) * N;
        const k0 = Math.floor(fi), k1 = Math.min(N, k0 + 1), kf = fi - k0;
        const bx = lerp(pts[k0][0], pts[k1][0], kf), by = lerp(pts[k0][1], pts[k1][1], kf);
        const fade = Math.pow(Math.sin(Math.PI * (u / grow)), 0.5);
        const halo = ctx.createRadialGradient(bx, by, 0, bx, by, 10);
        halo.addColorStop(0, rgba(mixRgb(f.cAlt, [255, 255, 255], 0.55), 0.55 * fade));
        halo.addColorStop(1, rgba(f.cAlt, 0));
        ctx.fillStyle = halo;
        ctx.beginPath(); ctx.arc(bx, by, 10, 0, TAU); ctx.fill();
        ctx.fillStyle = "rgba(255,255,255," + (0.92 * fade).toFixed(3) + ")";
        ctx.beginPath(); ctx.arc(bx, by, 1.9, 0, TAU); ctx.fill();
      }
    }

    // 文字侧端口：柔光 + 实心点 + 呼吸环
    if (grow > 0.86) {
      const pa = clamp((grow - 0.86) / 0.14, 0, 1);
      const halo = ctx.createRadialGradient(ax, ay, 0, ax, ay, 17);
      halo.addColorStop(0, rgba(f.cAlt, 0.24 * pa));
      halo.addColorStop(0.5, rgba(f.cThird, 0.10 * pa));
      halo.addColorStop(1, rgba(f.cThird, 0));
      ctx.fillStyle = halo;
      ctx.beginPath(); ctx.arc(ax, ay, 17, 0, TAU); ctx.fill();
      ctx.fillStyle = "rgba(255,255,255," + (0.96 * pa).toFixed(3) + ")";
      ctx.beginPath(); ctx.arc(ax, ay, 3.0 * pa, 0, TAU); ctx.fill();
      ctx.strokeStyle = rgba(f.cThird, 0.85 * pa); ctx.lineWidth = 1.25;
      ctx.beginPath(); ctx.arc(ax, ay, 6.4, 0, TAU); ctx.stroke();
      const pr = 10 + 2.4 * Math.sin(f.t * 2.4);
      ctx.strokeStyle = rgba(f.cThird, 0.25 * pa); ctx.lineWidth = 1;
      ctx.beginPath(); ctx.arc(ax, ay, pr, 0, TAU); ctx.stroke();
    }
    ctx.restore();
  }

  // ---------- 入场控制 ----------
  function introPlaying() {
    return !reduceMotion && state.introStart > 0 && performance.now() - state.introStart < T_END;
  }
  function skipIntro() {
    state.introStart = performance.now() - T_END - 30;
    state.reveal = 1;
    body.classList.remove("intro");
    measureAnchors();
  }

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
  }, { passive: true });

  window.addEventListener("pointerdown", (e) => {
    if (e.button !== undefined && e.button !== 0) return;
    if (e.isPrimary === false) return;
    if (introPlaying()) { skipIntro(); return; }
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
    setUIPage(Math.round(state.target));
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
    if (introPlaying()) { skipIntro(); return; }
    const now = performance.now();
    const raw = Math.abs(e.deltaY) >= Math.abs(e.deltaX) ? e.deltaY : e.deltaX;
    const delta = e.deltaMode === 1 ? raw * 32 : raw;
    if (now < wheelLockUntil) return;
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
    if (introPlaying()) { skipIntro(); return; }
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
      if (introPlaying()) { skipIntro(); return; }
      const p = parseInt(btn.dataset.page, 10);
      if (isNaN(p)) return;
      goTo(p);
    });
  });

  document.addEventListener("visibilitychange", () => { state.visible = !document.hidden; });

  function toggleOverdrive() {
    state.overdrive = !state.overdrive;
    body.classList.toggle("overdrive", state.overdrive);
    showToast(state.overdrive ? "高对比模式 · 按 E 退出" : "恢复标准配色");
  }

  function handleTap(x, y) {
    const c = state.center;
    if (Math.hypot(x - c.x, y - c.y) < state.stageScale * 1.05) {
      const now = Date.now();
      if (now - state.lastCoreClick < 1600) state.coreClicks++;
      else state.coreClicks = 1;
      state.lastCoreClick = now;
      if (state.coreClicks >= 5) { state.coreClicks = 0; toggleOverdrive(); }
    }
  }

  // ---------- 渲染循环 ----------
  let fpsFrames = 0, fpsLast = performance.now();

  function render(now) {
    requestAnimationFrame(render);
    if (!state.visible) return;

    ctx.clearRect(0, 0, W, H);
    if (!reduceMotion) state.t += 0.008;
    const t = state.t;

    // ---- 入场时钟 ----
    const it = state.introStart > 0 ? now - state.introStart : 0;
    const spinE = reduceMotion ? 1 : easeOutCubic(clamp((it - T_SPIN) / T_SPIN_DUR, 0, 1));
    const glideK = reduceMotion ? 1 : easeInOutCubic(clamp((it - T_GLIDE) / T_GLIDE_DUR, 0, 1));
    const appearK = reduceMotion ? 1 : easeOutCubic(clamp(it / 420, 0, 1));
    const reveal = reduceMotion ? 1 : easeOutCubic(clamp((it - T_CONTENT) / T_CONTENT_DUR, 0, 1));
    const connReveal = reduceMotion ? 1 : easeOutCubic(clamp((it - T_CONN) / T_CONN_DUR, 0, 1));
    state.reveal = reveal;
    if (it >= T_UI && body.classList.contains("intro")) body.classList.remove("intro");

    // 翻页位置平滑
    if (!state.dragging) {
      const k = reduceMotion ? 0.4 : 0.115;
      state.turn += (state.target - state.turn) * k;
      if (Math.abs(state.target - state.turn) < 0.0004) state.turn = state.target;
    }
    state.pitchUser += (state.pitchUserTarget - state.pitchUser) * 0.1;

    const turn = state.turn;
    // 翻页速度 → 连线弯曲：拖动 / 甩动时丝线被“带弯”，停下后弹回
    const turnDelta = turn - state.prevTurn;
    state.prevTurn = turn;
    state.turnSm += (turnDelta - state.turnSm) * 0.16;
    const bowTarget = reduceMotion ? 0 : clamp(-state.turnSm * 1200, -34, 34);
    state.curveBow += (bowTarget - state.curveBow) * (reduceMotion ? 1 : 0.085);
    setUIPage(clampPage(Math.round(state.dragging ? turn : state.target)));

    // 页面内容转场
    for (let i = 0; i < pageEls.length; i++) {
      const el = pageEls[i];
      const d = i - turn, ad = Math.abs(d);
      if (ad >= 1 || reveal <= 0.001) {
        if (el.style.visibility !== "hidden") { el.style.visibility = "hidden"; el.style.opacity = "0"; }
        el.style.pointerEvents = "none";
        if (el.getAttribute("aria-hidden") !== "true") el.setAttribute("aria-hidden", "true");
        continue;
      }
      el.style.visibility = "visible";
      el.style.opacity = (clamp(1 - ad * 2.3, 0, 1) * reveal).toFixed(3);
      const off = pageOffset(i, turn, reveal);
      el.style.transform = "translate3d(" + off[0].toFixed(1) + "px," + off[1].toFixed(1) + "px,0)";
      const interactive = ad < 0.3 && reveal > 0.9;
      el.style.pointerEvents = interactive ? "auto" : "none";
      const aria = interactive ? "false" : "true";
      if (el.getAttribute("aria-hidden") !== aria) el.setAttribute("aria-hidden", aria);
      el.style.zIndex = ad < 0.5 ? "2" : "1";
    }

    // 舞台：入场时居中放大 → 滑到右侧舞台
    const stage = getStage();
    const par = isMobile() ? 6 : 22;
    const tx = stage.x - state.px * par;
    const ty = stage.y - state.py * par * 0.72;
    const headerH = headerEl ? headerEl.offsetHeight : 56;
    const deckH = H - headerH;
    let ix, iy, iS;
    if (isMobile()) {
      ix = W * 0.5; iy = headerH + deckH * 0.46; iS = Math.min(W * 0.27, deckH * 0.16);
    } else {
      ix = W * 0.5; iy = headerH + deckH * 0.5; iS = Math.min(W * 0.185, deckH * 0.28);
    }
    const cx = lerp(ix, tx, glideK);
    const cy = lerp(iy, ty, glideK);
    const baseScale = lerp(iS, stage.scale, glideK) * (0.84 + 0.16 * appearK);
    state.center = { x: cx, y: cy };
    state.stageScale = baseScale;

    const P = palette();
    const od = state.overdrive;
    const cMain = od ? P.overdrive : P.core;
    const cAlt = od ? mixRgb(P.overdrive, [120, 122, 130], 0.45) : P.alt;
    const cThird = od ? P.overdrive : P.accent;

    // 模型姿态
    const f = turn - Math.floor(turn);
    const i0 = clampPage(Math.floor(turn));
    const i1 = clampPage(i0 + 1);
    const ks = f * f * (3 - 2 * f);
    const keyPitch = PITCH_KEYS[i0] + (PITCH_KEYS[i1] - PITCH_KEYS[i0]) * ks;
    const bob = reduceMotion ? 0 : Math.sin(t * 0.7) * 0.03;
    const modelKey = state.model;
    const turnRad = MODELS[modelKey].turnRad;
    const spinT = reduceMotion ? 0 : t;
    const swayAmp = modelKey === "nebula" ? 0.06 : (modelKey === "solar" ? 0.07 : 0.09);
    const sway = Math.sin(spinT * 0.42 + 0.6) * swayAmp;
    const ax = keyPitch + state.pitchUser + state.py * 0.12 + bob;
    // 向左拖动 → 翻页进度 +1，同时模型按 turnRad 旋转；入场时额外旋转并减速归位
    const introSpin = (1 - spinE) * MODELS[modelKey].introSpin * TAU;
    // 太阳系：行星按开普勒定律真实公转；相机以「当前页行星」的角速度反向旋转（追踪），
    // 使它始终停在模型左前方的焦点，其余行星相对它公转。翻页换行星时平滑转过去。
    let solarTrack = 0;
    if (modelKey === "solar") {
      if (reduceMotion) {
        state.solarTrack = 0;
      } else {
        const act = clampPage(Math.round(turn));
        const o = solOrbit(act, spinT);
        const baseAng = STATION_FOCUS + act * MODELS.solar.turnRad;
        let err = -(o.ang - baseAng) - state.solarTrack;
        err = Math.atan2(Math.sin(err), Math.cos(err));
        if (state.solarSnap) { state.solarTrack += err; state.solarSnap = false; }
        else state.solarTrack += err * 0.085;
      }
      solarTrack = state.solarTrack;
    }
    // 注意：追踪角在 drawSolar 内部绕「轨道面法线」旋转（先转轨道面、再做俯仰），
    // 不能直接加到 ay 上——否则倾斜后的椭圆会让被跟踪行星上下摆动。
    const ay = -turn * turnRad + state.px * 0.14 + sway + introSpin;

    // 模型切换入场
    const born = state.modelBorn > 0 ? clamp((now - state.modelBorn) / 520, 0, 1) : 1;
    const bornEase = 1 - Math.pow(1 - born, 3);
    const mScale = baseScale * (0.84 + 0.16 * bornEase);
    const modelAlpha = (0.2 + 0.8 * bornEase) * (0.10 + 0.90 * appearK);

    // 背景微粒
    for (let i = 0; i < stars.length; i++) {
      const s = stars[i];
      if (!reduceMotion) s.y -= s.s * 0.5;
      if (s.y < -2) { s.y = H + 2; s.x = Math.random() * W; }
      ctx.fillStyle = rgba(cMain, s.a * 0.24 * (0.3 + 0.7 * glideK));
      ctx.beginPath();
      ctx.arc(s.x - state.px * 6, s.y - state.py * 6, s.r * 0.9, 0, Math.PI * 2);
      ctx.fill();
    }

    // 舞台柔光：模型背后的主题色光晕（缓慢呼吸）+ 地面柔影，让模型“浮”在空间里
    {
      const breathe = 0.5 + 0.5 * Math.sin(t * 0.7);
      const hr = mScale * 2.5;
      const hg = ctx.createRadialGradient(cx, cy + mScale * 0.08, mScale * 0.15, cx, cy, hr);
      hg.addColorStop(0, rgba(cAlt, (0.11 + 0.035 * breathe) * glideK));
      hg.addColorStop(0.42, rgba(cMain, (0.06 + 0.02 * breathe) * glideK));
      hg.addColorStop(1, rgba(cMain, 0));
      ctx.fillStyle = hg;
      ctx.beginPath(); ctx.arc(cx, cy, hr, 0, TAU); ctx.fill();

      const shR = mScale * 1.35;
      ctx.save();
      ctx.translate(cx, cy + mScale * 1.46);
      ctx.scale(1, 0.20);
      const sg = ctx.createRadialGradient(0, 0, 0, 0, 0, shR);
      sg.addColorStop(0, rgba(cAlt, (modelKey === "nebula" || modelKey === "solar" ? 0.05 : 0.10) * glideK));
      sg.addColorStop(1, rgba(cAlt, 0));
      ctx.fillStyle = sg;
      ctx.beginPath(); ctx.arc(0, 0, shR, 0, TAU); ctx.fill();
      ctx.restore();
    }

    // 入场时的聚光光晕
    if (glideK < 1 && appearK > 0) {
      const glow = (1 - glideK) * appearK;
      const gr = ctx.createRadialGradient(cx, cy, 0, cx, cy, mScale * 2.4);
      gr.addColorStop(0, rgba(cAlt, 0.24 * glow));
      gr.addColorStop(0.45, rgba(cMain, 0.11 * glow));
      gr.addColorStop(1, rgba(cMain, 0));
      ctx.fillStyle = gr;
      ctx.beginPath(); ctx.arc(cx, cy, mScale * 2.4, 0, TAU); ctx.fill();
    }

    // 模型
    stationPts = [];
    ctx.save();
    ctx.globalAlpha = modelAlpha;
    if (modelKey === "earth") {
      drawEarth(cx, cy, mScale * 1.02, ax, ay, cMain, cAlt, cThird, state.solid);
    } else if (modelKey === "nebula") {
      drawNebula(cx, cy, mScale * 1.12, ax, ay, cMain, cAlt, cThird, state.solid);
    } else if (modelKey === "helix") {
      drawHelix(cx, cy, mScale, ax, ay, cMain, cAlt, cThird, state.solid);
    } else if (modelKey === "torus") {
      drawTorus(cx, cy, mScale, ax, ay, cMain, cAlt, cThird, state.solid);
    } else if (modelKey === "solar") {
      drawSolar(cx, cy, mScale * 1.02, ax, ay, cMain, cAlt, cThird, state.solid);
    } else {
      drawGeometry(cx, cy, mScale, ax, ay, cMain, cAlt, cThird, state.solid);
    }
    ctx.restore();

    // 站点与连线
    let grow = connReveal;
    if (reveal >= 1) {
      if (state.dragging) grow = 1;
      else grow = Math.min(connReveal, easeOutCubic(clamp((now - state.curveBorn) / 420, 0, 1)));
    }
    // 翻页到两页交界处时，文字、站点、丝线一起淡出（丝线换到新站点时不会突兀跳变）
    const pageFade = clamp(1 - Math.abs(turn - Math.round(turn)) * 2.3, 0, 1);
    const frame = {
      turn: turn, cx: cx, cy: cy, t: t,
      cMain: cMain, cAlt: cAlt, cThird: cThird,
      alpha: modelAlpha * pageFade, stAlpha: modelAlpha, pageFade: pageFade,
      od: od, reveal: reveal, grow: grow
    };
    drawConnector(frame);
    drawStations(frame);

    // 切换模型时的一圈扩散涟漪
    if (born < 1) {
      const rr = baseScale * (0.72 + 0.8 * bornEase);
      ctx.strokeStyle = rgba(cAlt, (1 - born) * 0.45);
      ctx.lineWidth = 1.5;
      ctx.beginPath(); ctx.arc(cx, cy, rr, 0, Math.PI * 2); ctx.stroke();
    }

    // HUD
    fpsFrames++;
    if (now - fpsLast >= 1000) {
      hudFps.textContent = Math.round(fpsFrames * 1000 / (now - fpsLast)) + " FPS";
      fpsFrames = 0; fpsLast = now;
    }
  }

  if (document.fonts && document.fonts.ready) {
    document.fonts.ready.then(() => measureAnchors()).catch(() => {});
  }
  requestAnimationFrame(render);
  loadRepos();
})();
