/* 三维动画个人主页 · 交互与轻量 3D 线框背景（无外部依赖，GitHub Pages 可直接运行） */
(function () {
  "use strict";

  // 年份
  const yearEl = document.getElementById("year");
  if (yearEl) yearEl.textContent = String(new Date().getFullYear());

  // 作品分类筛选
  const filters = document.querySelectorAll(".filter");
  const cards = document.querySelectorAll(".work-card");
  filters.forEach((btn) => {
    btn.addEventListener("click", () => {
      const key = btn.dataset.filter;
      filters.forEach((b) => b.classList.toggle("active", b === btn));
      cards.forEach((card) => {
        card.classList.toggle("hidden", key !== "all" && card.dataset.category !== key);
      });
    });
  });

  // 占位链接提示
  document.querySelectorAll("[data-placeholder]").forEach((el) => {
    el.addEventListener("click", (e) => {
      e.preventDefault();
      alert(el.dataset.placeholder);
    });
  });

  // 轻量 3D 线框：正二十面体顶点 + 星点，纯数学透视投影
  const canvas = document.getElementById("scene");
  if (!canvas) return;
  const ctx = canvas.getContext("2d");
  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  const phi = (1 + Math.sqrt(5)) / 2;
  const rawVerts = [
    [-1, phi, 0], [1, phi, 0], [-1, -phi, 0], [1, -phi, 0],
    [0, -1, phi], [0, 1, phi], [0, -1, -phi], [0, 1, -phi],
    [phi, 0, -1], [phi, 0, 1], [-phi, 0, -1], [-phi, 0, 1]
  ];
  const norm = Math.hypot(1, phi);
  const verts = rawVerts.map(([x, y, z]) => [x / norm, y / norm, z / norm]);
  const edges = [];
  for (let i = 0; i < verts.length; i++) {
    for (let j = i + 1; j < verts.length; j++) {
      const d = Math.hypot(
        verts[i][0] - verts[j][0],
        verts[i][1] - verts[j][1],
        verts[i][2] - verts[j][2]
      );
      if (d < 1.15) edges.push([i, j]);
    }
  }

  const stars = Array.from({ length: 90 }, () => ({
    x: Math.random(),
    y: Math.random(),
    r: Math.random() * 1.4 + 0.3,
    a: Math.random() * 0.5 + 0.15
  }));

  let w = 0, h = 0, dpr = 1;
  let mx = 0, my = 0;
  function resize() {
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    w = window.innerWidth;
    h = window.innerHeight;
    canvas.width = Math.round(w * dpr);
    canvas.height = Math.round(h * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }
  resize();
  window.addEventListener("resize", resize);
  window.addEventListener("pointermove", (e) => {
    mx = (e.clientX / w - 0.5) * 0.45;
    my = (e.clientY / h - 0.5) * 0.45;
  }, { passive: true });

  function rot(p, ax, ay) {
    let [x, y, z] = p;
    let c = Math.cos(ax), s = Math.sin(ax);
    [y, z] = [y * c - z * s, y * s + z * c];
    c = Math.cos(ay); s = Math.sin(ay);
    [x, z] = [x * c + z * s, -x * s + z * c];
    return [x, y, z];
  }

  let t = 0;
  function frame() {
    ctx.clearRect(0, 0, w, h);
    for (const st of stars) {
      ctx.fillStyle = `rgba(190, 205, 255, ${st.a})`;
      ctx.beginPath();
      ctx.arc(st.x * w, st.y * h, st.r, 0, Math.PI * 2);
      ctx.fill();
    }

    const scale = Math.min(w, h) * 0.28;
    const cx = w * 0.76 + mx * 30;
    const cy = h * 0.34 + my * 30;
    const ax = t * 0.35 + my * 0.6;
    const ay = t * 0.48 + mx * 0.6;
    const projected = verts.map((v) => {
      const [x, y, z] = rot(v, ax, ay);
      const depth = 3.2 / (3.2 - z);
      return [cx + x * scale * depth, cy + y * scale * depth, z];
    });

    edges.forEach(([i, j]) => {
      const a = projected[i], b = projected[j];
      const alpha = 0.12 + ((a[2] + b[2]) + 2) * 0.11;
      ctx.strokeStyle = `rgba(124, 140, 255, ${Math.max(0.08, Math.min(0.55, alpha))})`;
      ctx.lineWidth = 1.1;
      ctx.beginPath();
      ctx.moveTo(a[0], a[1]);
      ctx.lineTo(b[0], b[1]);
      ctx.stroke();
    });
    projected.forEach(([x, y, z]) => {
      ctx.fillStyle = `rgba(198, 120, 255, ${0.3 + (z + 1) * 0.25})`;
      ctx.beginPath();
      ctx.arc(x, y, 2.2, 0, Math.PI * 2);
      ctx.fill();
    });

    if (!reduceMotion) {
      t += 0.008;
      requestAnimationFrame(frame);
    }
  }
  frame();
})();
