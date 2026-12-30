/* =========================================================================
   TonyStarkinChina · Interactive 3D Code Universe
   纯原生 JS，无外部依赖；可直接在 GitHub Pages 运行。
   模块：CONFIG → BOOT → GITHUB DATA → 3D ENGINE → UI EFFECTS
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
  function palette() {
    return THEMES[document.body.dataset.theme || "iris"] || THEMES.iris;
  }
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

  // ---------- 风格切换（珍珠 / 虹彩 / 钛金）与渲染模式 ----------
  const themeBtns = Array.from(document.querySelectorAll(".theme-btn"));
  function applyTheme(name) {
    const key = THEMES[name] ? name : "iris";
    document.body.dataset.theme = key;
    themeBtns.forEach((b) => b.classList.toggle("active", b.dataset.theme === key));
    try { localStorage.setItem("tsc_theme", key); } catch (_) {}
  }
  themeBtns.forEach((btn) => btn.addEventListener("click", () => applyTheme(btn.dataset.theme)));
  const urlParams = new URLSearchParams(window.location.search);
  const savedTheme = (() => { try { return localStorage.getItem("tsc_theme"); } catch (_) { return null; } })();
  applyTheme(urlParams.get("theme") || savedTheme);

  const hudModeBtn = document.getElementById("mode-toggle");
  function toggleRenderMode() {
    state.solid = !state.solid;
    hudMode.textContent = state.solid ? "SOLID" : "WIREFRAME";
    showToast(state.solid ? "// 实体结构视图 · 按 V 回到线框" : "// 线框结构视图 · 按 V 切到实体");
  }
  if (hudModeBtn) hudModeBtn.addEventListener("click", toggleRenderMode);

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

  const observer = new IntersectionObserver((entries) => {
    entries.forEach((e) => {
      if (e.isIntersecting) { e.target.classList.add("in"); observer.unobserve(e.target); }
    });
  }, { threshold: 0.12 });
  document.querySelectorAll(".work-item, .stack-item").forEach((el) => {
    el.classList.add("reveal");
    observer.observe(el);
  });

  let toastTimer = null;
  function showToast(text) {
    const t = document.getElementById("toast");
    t.textContent = text;
    t.hidden = false;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => { t.hidden = true; }, 2600);
  }

  // ---------- GITHUB 数据加载 ----------
  let projects = [];
  const worksGrid = document.getElementById("works-grid");
  const filtersEl = document.getElementById("filters");
  const sourceBadge = document.getElementById("repo-source");

  function esc(str) {
    return String(str || "").replace(/[&<>"']/g, (c) => ({
      "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"
    }[c]));
  }

  function renderFilters(repos) {
    const langs = Array.from(new Set(repos.map((r) => r.language || "Other"))).slice(0, 9);
    filtersEl.querySelectorAll(".filter").forEach((b) => b.remove());
    const all = document.createElement("button");
    all.className = "filter active";
    all.dataset.lang = "all";
    all.type = "button";
    all.textContent = "全部";
    filtersEl.appendChild(all);
    langs.forEach((lang) => {
      const b = document.createElement("button");
      b.className = "filter";
      b.dataset.lang = lang;
      b.type = "button";
      b.textContent = lang;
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
      observer.observe(item);
    });
    const empty = document.createElement("p");
    empty.id = "empty-state";
    empty.className = "loading-line";
    empty.textContent = "暂无该语言的项目";
    empty.hidden = true;
    worksGrid.appendChild(empty);
  }

  async function loadRepos() {
    let repos = null;
    try {
      const res = await fetch("https://api.github.com/users/" + GITHUB_USER + "/repos?sort=updated&per_page=12&type=owner", {
        headers: { Accept: "application/vnd.github+json" }
      });
      if (res.ok) {
        const data = await res.json();
        repos = data.filter((r) => !r.fork && !r.archived).slice(0, 9);
        if (!repos.length) repos = data.slice(0, 9);
        sourceBadge.textContent = "LIVE · GITHUB API";
        document.getElementById("stat-status").textContent = "LIVE";
      }
    } catch (err) {
      console.warn("GitHub API 不可用，使用内置占位项目：", err);
    }
    if (!repos || !repos.length) {
      repos = FALLBACK_REPOS;
      sourceBadge.textContent = "OFFLINE · 占位项目";
      sourceBadge.classList.add("fallback");
      document.getElementById("stat-status").textContent = "LOCAL";
    }
    projects = repos;
    document.getElementById("stat-repos").textContent = String(repos.length);
    document.getElementById("stat-nodes").textContent = String(Math.min(repos.length, 8));
    renderFilters(repos);
    renderCards(repos);
    return repos;
  }

  // ---------- 3D ENGINE（Canvas 2D 真三维投影，无 WebGL/库依赖） ----------
  const canvas = document.getElementById("scene");
  const ctx = canvas.getContext("2d");
  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const tip = document.getElementById("node-tip");
  const hudMode = document.getElementById("hud-mode");
  const hudFps = document.getElementById("hud-fps");
  const hudCoords = document.getElementById("hud-coords");
  const hint = document.getElementById("hint");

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
  // 二十面体的 20 个三角面（用于实体渲染模式）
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

  const isMobile = () => W < 760;
  const starCount = () => (isMobile() ? 34 : 72);
  let stars = [];
  function buildStars() {
    stars = Array.from({ length: starCount() }, () => ({
      x: Math.random() * W, y: Math.random() * H,
      r: Math.random() * 1.4 + 0.35, a: Math.random() * 0.5 + 0.12,
      s: Math.random() * 0.35 + 0.1
    }));
  }
  buildStars();
  window.addEventListener("resize", buildStars);

  const state = {
    yaw: 0.35, pitch: -0.22,
    yawVel: 0, pitchVel: 0,
    px: 0, py: 0,        // 指针归一化视差
    scroll: 0,           // 0..1 页面滚动进度
    t: 0,
    dragging: false,
    moved: 0,
    downX: 0, downY: 0,
    lastX: 0, lastY: 0,
    hovered: -1,
    overdrive: false,
    solid: false,
    coreClicks: 0,
    lastCoreClick: 0,
    visible: true
  };

  function rotate(p, ax, ay) {
    let [x, y, z] = p;
    let c = Math.cos(ax), s = Math.sin(ax);
    [y, z] = [y * c - z * s, y * s + z * c];
    c = Math.cos(ay); s = Math.sin(ay);
    [x, z] = [x * c + z * s, -x * s + z * c];
    return [x, y, z];
  }

  function project(p, cx, cy, scale, focal) {
    const z = p[2];
    const k = focal / (focal - z);
    return [cx + p[0] * scale * k, cy + p[1] * scale * k, z];
  }

  function mixRgb(a, b, t) {
    return [
      Math.round(a[0] + (b[0] - a[0]) * t),
      Math.round(a[1] + (b[1] - a[1]) * t),
      Math.round(a[2] + (b[2] - a[2]) * t)
    ];
  }

  // 双色渐变线框：按边在画布中的高度插值，浅色背景上呈现细腻色相流动
  function drawWire(verts, edges, cx, cy, scale, focal, rgb, alphaMul, lineW, rgb2) {
    const pts = verts.map((v) => project(v, cx, cy, scale, focal));
    const ys = pts.map((p) => p[1]);
    const minY = Math.min.apply(null, ys), maxY = Math.max.apply(null, ys);
    const span = Math.max(1, maxY - minY);
    edges.forEach(([i, j]) => {
      const a = pts[i], b = pts[j];
      const depth = ((a[2] + b[2]) / 2 + 2) / 4; // 0..1
      const alpha = Math.max(0.10, Math.min(0.92, (0.18 + depth * 0.62) * alphaMul));
      const t = rgb2 ? Math.max(0, Math.min(1, ((a[1] + b[1]) / 2 - minY) / span)) : 0;
      const col = rgb2 ? mixRgb(rgb, rgb2, t) : rgb;
      ctx.strokeStyle = "rgba(" + col[0] + "," + col[1] + "," + col[2] + "," + alpha.toFixed(3) + ")";
      ctx.lineWidth = lineW * (0.75 + depth * 0.6);
      ctx.beginPath();
      ctx.moveTo(a[0], a[1]);
      ctx.lineTo(b[0], b[1]);
      ctx.stroke();
    });
    return pts;
  }

  // 指针交互（全局监听，避免内容层挡住拖拽）
  window.addEventListener("pointermove", (e) => {
    state.px = (e.clientX / W - 0.5) * 2;
    state.py = (e.clientY / H - 0.5) * 2;
    if (state.dragging) {
      const dx = e.clientX - state.lastX;
      const dy = e.clientY - state.lastY;
      state.moved += Math.abs(dx) + Math.abs(dy);
      state.yaw += dx * 0.007;
      state.pitch = Math.max(-1.2, Math.min(1.2, state.pitch + dy * 0.006));
      state.yawVel = dx * 0.002;
      state.pitchVel = dy * 0.0015;
      state.lastX = e.clientX;
      state.lastY = e.clientY;
      if (state.moved > 30) hint.classList.add("fade");
    }
  }, { passive: true });

  window.addEventListener("pointerdown", (e) => {
    if (e.target.closest("a, button, input, textarea, .work-item")) return;
    state.dragging = true;
    state.moved = 0;
    state.downX = state.lastX = e.clientX;
    state.downY = state.lastY = e.clientY;
    canvas.classList.add("dragging");
  });

  window.addEventListener("pointerup", (e) => {
    if (!state.dragging) return;
    state.dragging = false;
    canvas.classList.remove("dragging");
    if (state.moved < 8) handleTap(e.clientX, e.clientY);
  });

  const hudEls = Array.from(document.querySelectorAll(".hud"));
  window.addEventListener("scroll", () => {
    const max = Math.max(1, document.documentElement.scrollHeight - H);
    state.scroll = Math.min(1, window.scrollY / max);
    // 3D 只属于首屏：滚出后淡出，避免图形压在正文排版上
    const fade = Math.max(0, 1 - window.scrollY / Math.max(1, H * 0.8));
    canvas.style.opacity = fade.toFixed(3);
    canvas.style.pointerEvents = fade > 0.02 ? "auto" : "none";
    hudEls.forEach((el) => { el.style.opacity = fade.toFixed(3); });
  }, { passive: true });

  document.addEventListener("visibilitychange", () => { state.visible = !document.hidden; });
  window.addEventListener("keydown", (e) => {
    const k = e.key.toLowerCase();
    if (k === "e") toggleOverdrive();
    if (k === "v") toggleRenderMode();
  });

  function toggleOverdrive() {
    state.overdrive = !state.overdrive;
    document.body.classList.toggle("overdrive", state.overdrive);
    showToast(state.overdrive ? "// 高对比模式 · 按 E 退出" : "// 恢复标准配色");
  }

  function handleTap(x, y) {
    if (state.hovered >= 0 && projects[state.hovered]) {
      window.open(projects[state.hovered].html_url, "_blank", "noopener");
      return;
    }
    // 点击核心区域 5 次触发彩蛋
    const center = getCenter();
    if (Math.hypot(x - center.x, y - center.y) < 110) {
      const now = Date.now();
      if (now - state.lastCoreClick < 1600) state.coreClicks++;
      else state.coreClicks = 1;
      state.lastCoreClick = now;
      if (state.coreClicks >= 5) { state.coreClicks = 0; toggleOverdrive(); }
    }
  }

  function getCenter() {
    return isMobile()
      ? { x: W * 0.5, y: 146 }
      : { x: W * 0.75, y: H * 0.44 };
  }

  // 渲染循环
  let fpsFrames = 0, fpsLast = performance.now(), hudTick = 0;
  let nodeScreen = [];

  function render(now) {
    requestAnimationFrame(render);
    if (!state.visible) return;

    ctx.clearRect(0, 0, W, H);
    if (!reduceMotion) state.t += 0.008;

    // 惯性
    if (!state.dragging) {
      state.yaw += (0.0032 + state.yawVel);
      state.yawVel *= 0.92;
      state.pitchVel *= 0.92;
      state.pitch += state.pitchVel;
      state.pitch = Math.max(-1.2, Math.min(1.2, state.pitch));
    }

    const center = getCenter();
    const cx = center.x - state.px * 26;
    const cy = center.y - state.py * 18 + state.scroll * 40;
    const baseScale = (isMobile() ? Math.min(W, H) * 0.11 : Math.min(W, H) * 0.215) * (1 - state.scroll * 0.12);
    const focal = 5.2;
    const ax = state.pitch + state.py * 0.14;
    const ay = state.yaw + state.px * 0.14;
    const P = palette();
    const cMain = state.overdrive ? P.overdrive : P.core;
    const cAlt = state.overdrive ? mixRgb(P.overdrive, [120, 122, 130], 0.45) : P.alt;
    const cThird = state.overdrive ? P.overdrive : P.accent;

    // 极淡坐标微粒：给白色画面一点空间深度
    stars.forEach((s) => {
      if (!reduceMotion) s.y -= s.s * 0.55;
      if (s.y < -2) { s.y = H + 2; s.x = Math.random() * W; }
      ctx.fillStyle = "rgba(" + cMain[0] + "," + cMain[1] + "," + cMain[2] + "," + (s.a * 0.28).toFixed(2) + ")";
      ctx.beginPath(); ctx.arc(s.x + state.px * -6, s.y + state.py * -6, s.r * 0.9, 0, Math.PI * 2); ctx.fill();
    });

    // 轨道环（3 个不同倾角 + 细腻刻度）
    for (let r = 0; r < 3; r++) {
      const ringR = 1.55 + r * 0.32;
      const tilt = 0.45 + r * 0.5;
      const pts = [];
      for (let a = 0; a <= 72; a++) {
        const th = (a / 72) * Math.PI * 2;
        let p = [Math.cos(th) * ringR, 0, Math.sin(th) * ringR];
        p = rotate(p, tilt + state.t * (r % 2 ? 0.15 : -0.1), ay * 0.55);
        pts.push(project(p, cx, cy, baseScale, focal));
      }
      const c = r === 1 ? cAlt : cMain;
      ctx.strokeStyle = "rgba(" + c[0] + "," + c[1] + "," + c[2] + ",0.22)";
      ctx.lineWidth = 1;
      ctx.beginPath();
      pts.forEach((p, i) => i ? ctx.lineTo(p[0], p[1]) : ctx.moveTo(p[0], p[1]));
      ctx.stroke();
      if (r === 0) {
        ctx.strokeStyle = "rgba(" + c[0] + "," + c[1] + "," + c[2] + ",0.42)";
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

    if (state.solid) {
      // 实体结构视图：渐变着色三角面（色相随位置与法线光感过渡）
      const faces = ICO_F.map((f) => {
        const a = outer[f[0]], b = outer[f[1]], c = outer[f[2]];
        const u = [b[0] - a[0], b[1] - a[1], b[2] - a[2]];
        const v = [c[0] - a[0], c[1] - a[1], c[2] - a[2]];
        const n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
        const nl = Math.hypot(n[0], n[1], n[2]) || 1;
        return {
          pts: f.map((i) => project(outer[i], cx, cy, baseScale, focal)),
          z: (a[2] + b[2] + c[2]) / 3,
          yNorm: (a[1] + b[1] + c[1]) / 3 / 2 + 0.5,
          light: Math.max(0, (n[0] * -0.4 + n[1] * 0.55 + n[2] * 0.72) / nl)
        };
      }).sort((a, b) => a.z - b.z);
      faces.forEach((f) => {
        const base = mixRgb(cMain, cAlt, Math.max(0, Math.min(1, f.yNorm)));
        const mix = 0.14 + f.light * 0.42;
        const col = mixRgb([255, 255, 255], base, mix);
        ctx.fillStyle = "rgba(" + col[0] + "," + col[1] + "," + col[2] + ",0.92)";
        ctx.beginPath();
        ctx.moveTo(f.pts[0][0], f.pts[0][1]);
        ctx.lineTo(f.pts[1][0], f.pts[1][1]);
        ctx.lineTo(f.pts[2][0], f.pts[2][1]);
        ctx.closePath();
        ctx.fill();
      });
    }

    drawWire(outer, ICO_E, cx, cy, baseScale, focal, cMain, state.solid ? 1.05 : 1.0, 1.35, cAlt);
    drawWire(inner, OCT_E, cx, cy, baseScale * 0.52, focal, cThird, 0.72, 1.1, cMain);

    // 作品节点（最多 8 个，沿轨道分布）
    nodeScreen = [];
    const count = Math.min(projects.length, 8);
    let hovered = -1;
    const mx = state.px * (W / 2) + W / 2;
    const my = state.py * (H / 2) + H / 2;

    for (let i = 0; i < count; i++) {
      const th = (i / count) * Math.PI * 2 + state.t * 0.55;
      const orbitR = 2.05 + (i % 2) * 0.28;
      let p = [Math.cos(th) * orbitR, Math.sin(th * 2) * 0.35, Math.sin(th) * orbitR];
      p = rotate(p, 0.32 + ax * 0.5, ay * 0.6);
      const size = 0.11 + (i % 3) * 0.018;
      const cube = CUBE_V.map((v) => rotate([v[0] * size + p[0], v[1] * size + p[1], v[2] * size + p[2]], ax, ay + i));
      const rgb = mixRgb(cMain, cThird, i / Math.max(1, count - 1));
      const depth = Math.max(0.25, Math.min(1, (p[2] + 3) / 6));
      drawWire(cube, CUBE_E, cx, cy, baseScale, focal, rgb, 0.45 + depth * 0.55, 1.3);
      const sp = project(p, cx, cy, baseScale, focal);
      nodeScreen.push({ x: sp[0], y: sp[1], r: 18, index: i, depth: depth });

      // 节点中心亮点（白心 + 渐变环）
      ctx.fillStyle = "rgba(" + rgb[0] + "," + rgb[1] + "," + rgb[2] + "," + (0.55 + depth * 0.45).toFixed(2) + ")";
      ctx.beginPath(); ctx.arc(sp[0], sp[1], 2.6 + depth * 2.2, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = "rgba(255,255,255,0.95)";
      ctx.beginPath(); ctx.arc(sp[0], sp[1], 1.1 + depth * 0.8, 0, Math.PI * 2); ctx.fill();
    }
    nodeScreen.sort((a, b) => b.depth - a.depth);
    for (const n of nodeScreen) {
      if (Math.hypot(mx - n.x, my - n.y) < n.r) { hovered = n.index; break; }
    }
    state.hovered = hovered;

    if (hovered >= 0) {
      const n = nodeScreen.find((x) => x.index === hovered);
      const repo = projects[hovered];
      ctx.strokeStyle = "rgba(" + P.accent[0] + "," + P.accent[1] + "," + P.accent[2] + ",0.9)";
      ctx.lineWidth = 1.5;
      ctx.beginPath(); ctx.arc(n.x, n.y, 16, 0, Math.PI * 2); ctx.stroke();
      tip.innerHTML = "<strong>" + esc(repo.name) + "</strong><span>" + esc(repo.language || "Code") + " · 点击打开仓库 ↗</span>";
      tip.hidden = false;
      tip.style.left = Math.min(W - 260, Math.max(12, n.x + 18)) + "px";
      tip.style.top = Math.min(H - 70, Math.max(12, n.y - 20)) + "px";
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
      hudCoords.textContent = "X " + (state.yaw % 6.28).toFixed(2) + " · Y " + state.pitch.toFixed(2);
    }
    if (!hint.classList.contains("fade") && state.t > 8) hint.classList.add("fade");
  }

  if (urlParams.get("mode") === "solid") {
    state.solid = true;
    hudMode.textContent = "SOLID";
  }

  loadRepos().then(() => requestAnimationFrame(render));
})();
