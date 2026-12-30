/* =========================================================================
   TonyStarkinChina · Interactive 3D Code Universe — Deck Edition v2
   纯原生 JS，无第三方依赖；可直接在 GitHub Pages 运行。
   交互核心：拖动 / 滚轮 / 方向键旋转右侧 3D 模型（几何 / 钢铁侠 / 地球 /
             星云 / 螺旋 / 星环），转动角度与页面进度绑定，转到下一页。
   每个页面 = 模型上的一个站点（01–05），当前站点用一条渐变曲线连到左侧文字。
   入场：先只有模型 → 旋转 → 模型落位到右侧 → 文字与界面出现（任意输入可跳过）。
   模块：CONFIG → 工具 → STATE/BOOT → THEME/MODEL → GITHUB DATA →
         3D ENGINE（几何/钢铁侠/地球/星云/螺旋/星环）→ 站点与连线 → DECK CONTROLLER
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
    ironman: { label: "钢铁侠", turnRad: 0.22, introSpin: 0.62 },
    earth: { label: "地球", turnRad: TAU / 5, introSpin: 1.0 },
    nebula: { label: "星云", turnRad: TAU / 5, introSpin: 0.72 },
    helix: { label: "螺旋", turnRad: TAU / 5, introSpin: 1.4 },
    torus: { label: "星环", turnRad: TAU / 5, introSpin: 1.2 }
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
    curveBorn: 0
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

  // ---------- 模型切换（几何 / 钢铁侠 / 地球 / 星云 / 螺旋 / 星环）与渲染模式 ----------
  const modelBtns = Array.from(document.querySelectorAll(".model-switch .seg-btn"));
  function setModel(name) {
    const key = MODELS[name] ? name : "geometry";
    state.model = key;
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
  const NEB_A = Math.PI + 0.30; // 激活站点在星云上的屏幕方位
  const NEB_ST_R = [0.80, 0.54, 0.90, 0.62, 0.42];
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

  // ---------- 模型 2：钢铁侠（头盔 + 面甲 + 双眼 + 方舟反应堆 + 肩甲） ----------
  const IM = {
    hy: 0.36, ha: 0.54, hb: 0.62, hc: 0.56,
    red: [206, 36, 46], redDark: [122, 16, 26],
    gold: [238, 182, 86], goldDark: [158, 102, 34],
    arc: [70, 200, 255], arcCore: [244, 252, 255]
  };
  function imZ(x, yr) {
    const u = 1 - (x * x) / (IM.ha * IM.ha) - (yr * yr) / (IM.hb * IM.hb);
    return IM.hc * Math.sqrt(Math.max(0.015, u));
  }
  function imZt(x) { return 0.36 * Math.cos(clamp(x / 1.1, -1, 1) * 1.25) + 0.02; }
  function imPoint(x, yr, lift) { return [x, IM.hy + yr, imZ(x, yr) + (lift || 0)]; }
  const IM_FACE = [
    [0, 0.455], [-0.15, 0.435], [-0.27, 0.365], [-0.385, 0.215], [-0.438, 0.04], [-0.445, -0.10],
    [-0.39, -0.22], [-0.33, -0.36], [-0.26, -0.46], [-0.15, -0.545], [0, -0.575],
    [0.15, -0.545], [0.26, -0.46], [0.33, -0.36], [0.39, -0.22], [0.445, -0.10],
    [0.438, 0.04], [0.385, 0.215], [0.27, 0.365], [0.15, 0.435]
  ];
  const IM_EYE_L = [[-0.375, 0.185], [-0.075, 0.075], [-0.09, 0.005], [-0.365, 0.105]];
  const IM_EYE_R = IM_EYE_L.map((p) => [-p[0], p[1]]).reverse();
  const IM_LINES = [
    [[0, 0.45], [0, 0.14]],
    [[0, 0.14], [-0.075, 0.075]],
    [[0, 0.14], [0.075, 0.075]],
    [[-0.375, 0.185], [-0.405, 0.225]],
    [[0.375, 0.185], [0.405, 0.225]],
    [[-0.032, 0.085], [-0.058, -0.005], [-0.046, -0.075]],
    [[0.032, 0.085], [0.058, -0.005], [0.046, -0.075]],
    [[-0.068, -0.088], [0.068, -0.088]],
    [[-0.362, 0.10], [-0.33, -0.04], [-0.27, -0.19], [-0.222, -0.255]],
    [[0.362, 0.10], [0.33, -0.04], [0.27, -0.19], [0.222, -0.255]],
    [[-0.235, -0.32], [-0.185, -0.44], [-0.128, -0.52]],
    [[0.235, -0.32], [0.185, -0.44], [0.128, -0.52]]
  ];
  const IM_MOUTH = [[-0.215, -0.272], [0.215, -0.272], [0.215, -0.304], [-0.215, -0.304]];
  const IM_TORSO = [
    [-0.24, -0.42], [0.24, -0.42], [0.46, -0.48], [0.74, -0.55], [0.96, -0.66], [1.08, -0.82],
    [1.05, -1.02], [0.92, -1.08], [0.62, -1.10], [-0.62, -1.10], [-0.92, -1.08], [-1.05, -1.02],
    [-1.08, -0.82], [-0.96, -0.66], [-0.74, -0.55], [-0.46, -0.48]
  ];
  const IM_NECK = [[-0.17, -0.22], [0.17, -0.22], [0.235, -0.47], [-0.235, -0.47]];
  const IM_TORSO_LINES = [
    [[-0.27, -0.51], [-0.62, -0.615], [-0.95, -0.715]],
    [[0.27, -0.51], [0.62, -0.615], [0.95, -0.715]],
    [[-0.60, -0.63], [-0.57, -0.85], [-0.63, -1.08]],
    [[0.60, -0.63], [0.57, -0.85], [0.63, -1.08]]
  ];
  const IM_COLLAR = [[-0.245, -0.455], [0, -0.625], [0.245, -0.455]];
  const IM_REACTOR = [0, -0.85];
  const IM_STN = [
    imPoint(0, 0.37, 0.05),
    imPoint(-0.405, 0.235, 0.05),
    [0, IM_REACTOR[1], imZt(0) + 0.05],
    [-0.74, -0.80, imZt(-0.74) + 0.06],
    [0.553, IM.hy + 0.10, 0.08]
  ];
  // 头盔穹顶（低多边形椭球壳）
  const IM_DOME = [];
  (function buildDome() {
    const NT = 20, NP = 10, lat0 = -1.34, lat1 = 1.34;
    function pt(i, j) {
      const th = -Math.PI + (j / NT) * TAU;
      const ph = lat0 + (i / NP) * (lat1 - lat0);
      const cp = Math.cos(ph), sp = Math.sin(ph);
      return [IM.ha * cp * Math.sin(th), IM.hb * sp, IM.hc * cp * Math.cos(th)];
    }
    for (let i = 0; i < NP; i++) {
      for (let j = 0; j < NT; j++) {
        const a = pt(i, j), b = pt(i, j + 1), c = pt(i + 1, j + 1), d = pt(i + 1, j);
        const cxq = (a[0] + b[0] + c[0] + d[0]) / 4;
        const cyq = (a[1] + b[1] + c[1] + d[1]) / 4;
        const czq = (a[2] + b[2] + c[2] + d[2]) / 4;
        IM_DOME.push({
          v: [
            [a[0], a[1] + IM.hy, a[2]], [b[0], b[1] + IM.hy, b[2]],
            [c[0], c[1] + IM.hy, c[2]], [d[0], d[1] + IM.hy, d[2]]
          ],
          n: [cxq / (IM.ha * IM.ha), cyq / (IM.hb * IM.hb), czq / (IM.hc * IM.hc)]
        });
      }
    }
  })();

  function drawIronman(cx, cy, S, ax, ay, cMain, cAlt, cThird, solid) {
    const od = state.overdrive;
    const tint = (c) => od ? [Math.round(c[0] * 0.3 + c[1] * 0.59 + c[2] * 0.11),
                              Math.round(c[0] * 0.3 + c[1] * 0.59 + c[2] * 0.11),
                              Math.round(c[0] * 0.3 + c[1] * 0.59 + c[2] * 0.11)] : c;
    const red = tint(IM.red), redDark = tint(IM.redDark);
    const gold = tint(IM.gold), goldDark = tint(IM.goldDark);
    const arcCol = od ? [150, 160, 170] : IM.arc;
    const arcCore = od ? [252, 252, 252] : IM.arcCore;
    const lw = Math.max(1, S / 150);
    const L = [-0.38, 0.55, 0.74];
    const P = (p) => projectU(p, cx, cy, S);
    const axT = ax * 0.55, ayT = ay * 0.55;   // 躯干跟随角度更小，像半身像
    const axN = ax * 0.78, ayN = ay * 0.78;
    ctx.lineJoin = "round";
    ctx.lineCap = "round";

    // 1) 颈部（在高光色上做分段）
    {
      const zN = (x) => 0.20 * Math.cos(clamp(x / 0.3, -1, 1) * 1.3) + 0.02;
      const np = IM_NECK.map(([x, y]) => P(rotate([x, y, zN(x)], axN, ayN)));
      const ng = ctx.createLinearGradient(cx - S * 0.2, cy, cx + S * 0.2, cy + S * 0.6);
      if (solid) {
        ng.addColorStop(0, rgba(mixRgb(gold, [255, 255, 255], 0.25), 0.97));
        ng.addColorStop(1, rgba(mixRgb(gold, goldDark, 0.6), 0.97));
      } else {
        ng.addColorStop(0, rgba(mixRgb(gold, [255, 255, 255], 0.7), 0.75));
        ng.addColorStop(1, rgba(mixRgb(goldDark, [255, 255, 255], 0.62), 0.65));
      }
      ctx.fillStyle = ng;
      polyPath(np); ctx.fill();
      ctx.strokeStyle = rgba(solid ? goldDark : mixRgb(goldDark, gold, 0.35), 0.72);
      ctx.lineWidth = lw * 1.2; ctx.stroke();
      ctx.strokeStyle = rgba(goldDark, solid ? 0.5 : 0.5);
      ctx.lineWidth = lw;
      for (let k = 0; k < 3; k++) {
        const y = -0.28 - k * 0.06;
        const a = P(rotate([-0.185, y, zN(-0.185)], axN, ayN));
        const b = P(rotate([0.185, y, zN(0.185)], axN, ayN));
        ctx.beginPath(); ctx.moveTo(a[0], a[1]); ctx.lineTo(b[0], b[1]); ctx.stroke();
      }
    }

    // 2) 胸甲
    {
      const tor3 = IM_TORSO.map(([x, y]) => rotate([x, y, imZt(x)], axT, ayT));
      const torP = tor3.map(P);
      let tz = 0; for (const p of tor3) tz += p[2]; tz /= tor3.length;
      const depthK = clamp((tz + 0.5) / 1.1, 0.3, 1);
      const tg = ctx.createLinearGradient(cx - S * 1.0, cy - S * 0.2, cx + S * 1.0, cy + S * 1.0);
      if (solid) {
        tg.addColorStop(0, rgba(mixRgb(red, [255, 255, 255], 0.22), 0.97));
        tg.addColorStop(0.55, rgba(red, 0.97));
        tg.addColorStop(1, rgba(redDark, 0.97));
      } else {
        tg.addColorStop(0, rgba(mixRgb(red, [255, 255, 255], 0.84), 0.58 * depthK));
        tg.addColorStop(1, rgba(mixRgb(redDark, [255, 255, 255], 0.76), 0.5 * depthK));
      }
      ctx.fillStyle = tg;
      polyPath(torP); ctx.fill();
      ctx.strokeStyle = rgba(solid ? redDark : red, solid ? 0.6 : 0.62 * depthK);
      ctx.lineWidth = lw * 1.5; ctx.stroke();
      // 装甲缝线
      ctx.strokeStyle = rgba(solid ? redDark : red, solid ? 0.55 : 0.5 * depthK);
      ctx.lineWidth = lw * 1.1;
      for (const line of IM_TORSO_LINES) {
        const pts = line.map(([x, y]) => P(rotate([x, y, imZt(x) + 0.012], axT, ayT)));
        tracePath(pts); ctx.stroke();
      }
      const col = IM_COLLAR.map(([x, y]) => P(rotate([x, y, imZt(x) + 0.012], axT, ayT)));
      ctx.strokeStyle = rgba(solid ? goldDark : gold, 0.85);
      ctx.lineWidth = lw * 1.3;
      tracePath(col); ctx.stroke();
    }

    // 3) 头盔穹顶
    {
      const quads = [];
      for (let qi = 0; qi < IM_DOME.length; qi++) {
        const q = IM_DOME[qi];
        const rn = rotate(q.n, ax, ay);
        const nl = Math.hypot(rn[0], rn[1], rn[2]) || 1;
        const nz = rn[2] / nl;
        if (nz <= 0.02) continue;
        const rv = q.v.map((v) => rotate(v, ax, ay));
        const light = Math.max(0, (rn[0] * L[0] + rn[1] * L[1] + rn[2] * L[2]) / nl);
        let zs = 0; for (const v of rv) zs += v[2];
        quads.push({ p: rv.map(P), z: zs / 4, light: light, nz: nz });
      }
      quads.sort((a, b) => a.z - b.z);
      for (const q of quads) {
        if (solid) {
          const base = mixRgb(redDark, red, 0.22 + 0.78 * q.light);
          ctx.fillStyle = rgba(mixRgb(base, [255, 255, 255], 0.05 + 0.12 * q.light), 0.97);
          polyPath(q.p); ctx.fill();
          ctx.strokeStyle = rgba(redDark, 0.22);
          ctx.lineWidth = 0.6; ctx.stroke();
        } else {
          ctx.strokeStyle = rgba(mixRgb(red, redDark, 0.2), 0.05 + 0.30 * q.nz);
          ctx.lineWidth = lw;
          ctx.beginPath();
          ctx.moveTo(q.p[0][0], q.p[0][1]); ctx.lineTo(q.p[1][0], q.p[1][1]);
          ctx.lineTo(q.p[2][0], q.p[2][1]); ctx.lineTo(q.p[3][0], q.p[3][1]);
          ctx.closePath(); ctx.stroke();
        }
      }
    }

    // 4) 耳侧圆盘
    const drawEar = (sx) => {
      const yc = IM.hy + 0.10, r = 0.13, xx = sx * (IM.ha + 0.015);
      const cen = rotate([xx, yc, 0], ax, ay);
      if (cen[2] < -0.02) return;
      const ring = [], inner = [];
      for (let k = 0; k < 18; k++) {
        const t = (k / 18) * TAU;
        ring.push(P(rotate([xx, yc + Math.cos(t) * r, Math.sin(t) * r], ax, ay)));
      }
      for (let k = 0; k < 14; k++) {
        const t = (k / 14) * TAU;
        inner.push(P(rotate([xx, yc + Math.cos(t) * r * 0.5, Math.sin(t) * r * 0.5], ax, ay)));
      }
      ctx.fillStyle = solid ? rgba(redDark, 0.95) : rgba(mixRgb(redDark, [255, 255, 255], 0.55), 0.72);
      polyPath(ring); ctx.fill();
      ctx.strokeStyle = rgba(solid ? gold : red, solid ? 0.9 : 0.68);
      ctx.lineWidth = lw * 1.3; ctx.stroke();
      ctx.strokeStyle = rgba(goldDark, 0.72); ctx.lineWidth = lw;
      polyPath(inner); ctx.stroke();
    };
    drawEar(-1);
    drawEar(1);

    // 5) 金色面甲（正对镜头时才绘制）
    const faceRot = IM_FACE.map(([x, yr]) => rotate(imPoint(x, yr, 0.028), ax, ay));
    let fz = 0; for (const v of faceRot) fz += v[2]; fz /= faceRot.length;
    if (fz > 0.02) {
      const fp = faceRot.map(P);
      const fg = ctx.createLinearGradient(cx - S * 0.44, cy - S * 0.62, cx + S * 0.44, cy + S * 0.56);
      if (solid) {
        fg.addColorStop(0, rgba(mixRgb(gold, [255, 255, 255], 0.42), 0.97));
        fg.addColorStop(0.5, rgba(gold, 0.97));
        fg.addColorStop(1, rgba(mixRgb(gold, goldDark, 0.68), 0.97));
      } else {
        fg.addColorStop(0, "rgba(255, 248, 230, 0.88)");
        fg.addColorStop(1, "rgba(255, 238, 206, 0.66)");
      }
      ctx.fillStyle = fg;
      polyPath(fp); ctx.fill();
      ctx.strokeStyle = rgba(solid ? goldDark : mixRgb(goldDark, gold, 0.3), 0.85);
      ctx.lineWidth = lw * 1.5; ctx.stroke();
      // 甲片分割线
      ctx.strokeStyle = rgba(mixRgb(goldDark, redDark, 0.35), solid ? 0.72 : 0.62);
      ctx.lineWidth = lw * 1.05;
      for (const line of IM_LINES) {
        const pts = line.map(([x, yr]) => P(rotate(imPoint(x, yr, 0.034), ax, ay)));
        tracePath(pts); ctx.stroke();
      }
      // 嘴部开槽
      const mouthP = IM_MOUTH.map(([x, yr]) => P(rotate(imPoint(x, yr, 0.034), ax, ay)));
      ctx.fillStyle = rgba(mixRgb(goldDark, [70, 36, 24], 0.5), solid ? 0.86 : 0.78);
      polyPath(mouthP); ctx.fill();
      ctx.strokeStyle = rgba(goldDark, 0.55); ctx.lineWidth = lw; ctx.stroke();
      const m1 = P(rotate(imPoint(0, -0.272, 0.036), ax, ay));
      const m2 = P(rotate(imPoint(0, -0.312, 0.036), ax, ay));
      ctx.strokeStyle = rgba(goldDark, 0.6);
      ctx.beginPath(); ctx.moveTo(m1[0], m1[1]); ctx.lineTo(m2[0], m2[1]); ctx.stroke();
      // 双眼（发光）
      const eye = (poly) => {
        const pts = poly.map(([x, yr]) => P(rotate(imPoint(x, yr, 0.036), ax, ay)));
        let ex = 0, ey = 0; for (const p of pts) { ex += p[0]; ey += p[1]; }
        ex /= pts.length; ey /= pts.length;
        const gr = ctx.createRadialGradient(ex, ey, 0, ex, ey, S * 0.30);
        gr.addColorStop(0, rgba(arcCol, solid ? 0.46 : 0.34));
        gr.addColorStop(1, rgba(arcCol, 0));
        ctx.fillStyle = gr;
        ctx.beginPath(); ctx.arc(ex, ey, S * 0.30, 0, TAU); ctx.fill();
        polyPath(pts);
        ctx.fillStyle = rgba(arcCore, 0.96); ctx.fill();
        ctx.strokeStyle = rgba(arcCol, 0.9); ctx.lineWidth = lw * 1.2; ctx.stroke();
      };
      eye(IM_EYE_L);
      eye(IM_EYE_R);
    }

    // 6) 方舟反应堆
    {
      const rx = IM_REACTOR[0], ry = IM_REACTOR[1], rz = imZt(0) + 0.04;
      const ringPts = (r, n) => {
        const arr = [];
        for (let k = 0; k < n; k++) {
          const t = (k / n) * TAU;
          arr.push(P(rotate([rx + Math.cos(t) * r, ry + Math.sin(t) * r, rz], axT, ayT)));
        }
        return arr;
      };
      const cen = P(rotate([rx, ry, rz], axT, ayT));
      const gr = ctx.createRadialGradient(cen[0], cen[1], 0, cen[0], cen[1], S * 0.46);
      gr.addColorStop(0, rgba(arcCol, solid ? 0.42 : 0.32));
      gr.addColorStop(0.5, rgba(arcCol, 0.12));
      gr.addColorStop(1, rgba(arcCol, 0));
      ctx.fillStyle = gr;
      ctx.beginPath(); ctx.arc(cen[0], cen[1], S * 0.46, 0, TAU); ctx.fill();

      const outer = ringPts(0.185, 28), mid = ringPts(0.125, 24), core = ringPts(0.078, 18);
      ctx.fillStyle = rgba(arcCol, solid ? 0.30 : 0.14);
      polyPath(outer); ctx.fill();
      ctx.strokeStyle = rgba(arcCol, 0.85); ctx.lineWidth = lw * 1.7;
      polyPath(outer); ctx.stroke();
      ctx.strokeStyle = rgba(arcCol, 0.62); ctx.lineWidth = lw * 1.05;
      polyPath(mid); ctx.stroke();
      // 辐条
      ctx.strokeStyle = rgba(arcCol, 0.7); ctx.lineWidth = lw * 1.2;
      for (let k = 0; k < 8; k++) {
        const t = (k / 8) * TAU + 0.2;
        const a = P(rotate([rx + Math.cos(t) * 0.128, ry + Math.sin(t) * 0.128, rz], axT, ayT));
        const b = P(rotate([rx + Math.cos(t) * 0.182, ry + Math.sin(t) * 0.182, rz], axT, ayT));
        ctx.beginPath(); ctx.moveTo(a[0], a[1]); ctx.lineTo(b[0], b[1]); ctx.stroke();
      }
      ctx.fillStyle = rgba(arcCore, 0.97);
      polyPath(core); ctx.fill();
      ctx.strokeStyle = rgba([255, 255, 255], 0.9); ctx.lineWidth = lw; ctx.stroke();
    }

    // 7) 页面站点
    for (let i = 0; i < TOTAL_PAGES; i++) {
      const bodyPart = (i === 2 || i === 3);
      const rp = rotate(IM_STN[i], bodyPart ? axT : ax, bodyPart ? ayT : ay);
      const sp = P(rp);
      stationPts[i] = { x: sp[0], y: sp[1], d: clamp(rp[2] / 0.62, -1, 1) };
    }
  }

  // ---------- 模型 3：地球（大陆点阵 + 经纬网 + 大气光晕） ----------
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

  // ---------- 模型 4：星云（预烘焙螺旋星云纹理） ----------
  function getNebulaTexture(cMain, cAlt, cThird, solid, pkey) {
    const key = pkey + (solid ? "|s" : "|w");
    let tex = nebTexCache.get(key);
    if (tex) return tex;
    tex = document.createElement("canvas");
    tex.width = tex.height = NEB_TEX;
    const t = tex.getContext("2d");
    const C = NEB_TEX / 2, U = C / NEB_HALF;
    const cosX = Math.cos(0.62), sinX = Math.sin(0.62);
    const f0 = 4.6;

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

    const coreCol = mixRgb(cAlt, [255, 255, 255], 0.55);
    const core = t.createRadialGradient(C, C, 0, C, C, U * 0.62);
    core.addColorStop(0, rgba(coreCol, solid ? 0.9 : 0.68));
    core.addColorStop(0.4, rgba(mixRgb(cMain, [255, 255, 255], 0.3), solid ? 0.32 : 0.2));
    core.addColorStop(1, rgba(cMain, 0));
    t.fillStyle = core;
    t.beginPath(); t.arc(C, C, U * 0.62, 0, Math.PI * 2); t.fill();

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
    const rot = ay * 0.9;
    const squash = clamp(1 + (ax + 0.19) * 0.5 + Math.sin(spinT * 0.8) * 0.015, 0.76, 1.12);
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(rot);
    ctx.scale(1, squash);
    ctx.drawImage(tex, -size / 2, -size / 2, size, size);
    ctx.restore();
    // 站点：按纹理同一套仿射变换落在星云平面上
    const step = 0.9 * MODELS.nebula.turnRad;
    for (let i = 0; i < TOTAL_PAGES; i++) {
      const ang = NEB_A + i * step + rot;
      const rr = NEB_ST_R[i] * R;
      stationPts[i] = { x: cx + Math.cos(ang) * rr, y: cy + Math.sin(ang) * rr * squash, d: 0.7 };
    }
  }

  // ---------- 模型 5：螺旋（双螺旋链 + 碱基对横档） ----------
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

  // ---------- 模型 6：星环（渐变环面） ----------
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

  // ---------- 翻页 UI 同步 ----------
  function setUIPage(idx) {
    idx = clampPage(idx);
    if (state.uiPage === idx) return;
    const first = state.uiPage === -1;
    state.uiPage = idx;
    if (!first) state.curveBorn = performance.now();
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
      const vis = isAct ? 1 : 0.28 + 0.52 * front;
      const col = mixRgb(f.cMain, f.cThird, i / (TOTAL_PAGES - 1));
      ctx.save();
      ctx.globalAlpha = f.alpha;
      if (isAct) {
        const halo = ctx.createRadialGradient(s.x, s.y, 0, s.x, s.y, 28);
        halo.addColorStop(0, rgba(f.cMain, 0.30));
        halo.addColorStop(0.5, rgba(f.cAlt, 0.12));
        halo.addColorStop(1, rgba(f.cAlt, 0));
        ctx.fillStyle = halo;
        ctx.beginPath(); ctx.arc(s.x, s.y, 28, 0, TAU); ctx.fill();
      }
      // 圆点
      ctx.fillStyle = rgba(col, 0.92 * vis);
      ctx.beginPath(); ctx.arc(s.x, s.y, isAct ? 4 : 2.4, 0, TAU); ctx.fill();
      ctx.fillStyle = "rgba(255,255,255," + (0.94 * vis).toFixed(3) + ")";
      ctx.beginPath(); ctx.arc(s.x, s.y, isAct ? 1.6 : 0.9, 0, TAU); ctx.fill();
      if (isAct) {
        const pr = 10.5 + Math.sin(f.t * 2.2) * 0.9;
        const g = ctx.createLinearGradient(s.x - pr, s.y - pr, s.x + pr, s.y + pr);
        g.addColorStop(0, rgba(f.cMain, 0.92));
        g.addColorStop(0.5, rgba(f.cAlt, 0.92));
        g.addColorStop(1, rgba(f.cThird, 0.92));
        ctx.strokeStyle = g; ctx.lineWidth = 1.6;
        ctx.beginPath(); ctx.arc(s.x, s.y, pr, 0, TAU); ctx.stroke();
        ctx.strokeStyle = rgba(f.cAlt, 0.24); ctx.lineWidth = 1;
        ctx.beginPath(); ctx.arc(s.x, s.y, pr + 5, 0, TAU); ctx.stroke();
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
      ctx.strokeStyle = "rgba(255,255,255," + (0.86 * (isAct ? 1 : 0.5 + 0.5 * front)).toFixed(3) + ")";
      ctx.strokeText(label, lx, ly);
      ctx.fillStyle = rgba(isAct ? mixRgb(col, ink, 0.35) : ink, isAct ? 0.92 : 0.34 + 0.4 * front);
      ctx.fillText(label, lx, ly);
      ctx.restore();
    }
  }

  // ---------- 站点 → 文字的渐变曲线 ----------
  function drawConnector(f) {
    if (f.grow <= 0.004) return;
    const turn = clamp(f.turn, 0, TOTAL_PAGES - 1);
    const i0 = Math.floor(Math.min(turn, TOTAL_PAGES - 1 - 1e-6));
    const fr = turn - i0;
    const i1 = Math.min(i0 + 1, TOTAL_PAGES - 1);
    const w = fr * fr * (3 - 2 * fr);
    const s0 = stationPts[i0], s1 = stationPts[i1];
    if (!s0 || !s1) return;
    const sx = lerp(s0.x, s1.x, w), sy = lerp(s0.y, s1.y, w);
    const a0 = anchorAt(i0, turn, f.reveal), a1 = anchorAt(i1, turn, f.reveal);
    const ax = lerp(a0.x, a1.x, w), ay = lerp(a0.y, a1.y, w);
    const dx = ax - sx, dy = ay - sy;
    if (Math.hypot(dx, dy) < 6) return;
    let c1x, c1y, c2x, c2y;
    if (isMobile()) {
      c1x = sx; c1y = sy + dy * 0.5;
      c2x = ax; c2y = ay - dy * 0.5;
    } else {
      c1x = sx + dx * 0.42; c1y = sy;
      c2x = ax - dx * 0.42; c2y = ay;
    }
    const grow = clamp(f.grow, 0.02, 1);
    const steps = Math.max(2, Math.ceil(30 * grow));
    const pts = [];
    for (let k = 0; k <= steps; k++) {
      const tt = (k / steps) * grow;
      const u = 1 - tt;
      pts.push([
        u * u * u * sx + 3 * u * u * tt * c1x + 3 * u * tt * tt * c2x + tt * tt * tt * ax,
        u * u * u * sy + 3 * u * u * tt * c1y + 3 * u * tt * tt * c2y + tt * tt * tt * ay
      ]);
    }
    const grad = ctx.createLinearGradient(sx, sy, ax, ay);
    grad.addColorStop(0, rgba(f.cMain, 0.92));
    grad.addColorStop(0.55, rgba(f.cAlt, 0.92));
    grad.addColorStop(1, rgba(f.cThird, 0.92));
    ctx.save();
    ctx.globalAlpha = f.alpha;
    ctx.lineCap = "round"; ctx.lineJoin = "round";
    tracePath(pts); ctx.strokeStyle = rgba(f.cAlt, 0.09); ctx.lineWidth = 7; ctx.stroke();
    tracePath(pts); ctx.strokeStyle = grad; ctx.lineWidth = 1.7; ctx.stroke();
    if (grow > 0.9) {
      // 文字侧端口
      ctx.fillStyle = rgba(f.cAlt, 0.95);
      ctx.beginPath(); ctx.arc(ax, ay, 3.2, 0, TAU); ctx.fill();
      ctx.strokeStyle = rgba(f.cThird, 0.9); ctx.lineWidth = 1.5;
      ctx.beginPath(); ctx.arc(ax, ay, 6.5, 0, TAU); ctx.stroke();
      const pr = 9 + 2.5 * Math.sin(f.t * 2.6);
      ctx.strokeStyle = rgba(f.cThird, 0.28); ctx.lineWidth = 1;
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
    const swayAmp = modelKey === "ironman" ? 0.035 : (modelKey === "nebula" ? 0.06 : 0.09);
    const sway = Math.sin(spinT * 0.42 + 0.6) * swayAmp;
    const pitchMul = modelKey === "ironman" ? 0.7 : 1;
    const ax = (keyPitch + state.pitchUser) * pitchMul + state.py * 0.12 + bob;
    // 向左拖动 → 翻页进度 +1，同时模型按 turnRad 旋转；入场时额外旋转并减速归位
    const introSpin = (1 - spinE) * MODELS[modelKey].introSpin * TAU;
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
    if (modelKey === "ironman") {
      drawIronman(cx, cy, mScale, ax, ay, cMain, cAlt, cThird, state.solid);
    } else if (modelKey === "earth") {
      drawEarth(cx, cy, mScale * 1.02, ax, ay, cMain, cAlt, cThird, state.solid);
    } else if (modelKey === "nebula") {
      drawNebula(cx, cy, mScale, ax, ay, cMain, cAlt, cThird, state.solid);
    } else if (modelKey === "helix") {
      drawHelix(cx, cy, mScale, ax, ay, cMain, cAlt, cThird, state.solid);
    } else if (modelKey === "torus") {
      drawTorus(cx, cy, mScale, ax, ay, cMain, cAlt, cThird, state.solid);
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
    const frame = {
      turn: turn, cx: cx, cy: cy, t: t,
      cMain: cMain, cAlt: cAlt, cThird: cThird,
      alpha: modelAlpha, od: od, reveal: reveal, grow: grow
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
