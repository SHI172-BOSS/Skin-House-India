/* Skin House India: skin-cell burst on tap/click.
 * Tap or click anywhere that isn't a button, link or form field and a few small, soft
 * skin cells (translucent membrane, tinted cytoplasm, a nucleus) drift out of that point,
 * float gently upwards and fade. Calm and medical rather than sparkly.
 * Runs on a fixed 2D canvas that ignores pointer events, so it never blocks taps or scrolling.
 * Disabled when the visitor prefers reduced motion.
 */
(() => {
  "use strict";
  const reduced = window.matchMedia("(prefers-reduced-motion: reduce)");
  const coarse = window.matchMedia("(pointer: coarse)").matches || window.innerWidth < 768;
  // membrane / cytoplasm / nucleus tints taken from the brand palette
  const TINTS = [
    { m: "127,242,223", c: "127,242,223", n: "243,207,122" }, // aqua cell, gold nucleus
    { m: "245,169,196", c: "245,169,196", n: "127,242,223" }, // rose cell, aqua nucleus
    { m: "255,214,190", c: "255,200,180", n: "245,169,196" }, // peach skin cell, rose nucleus
  ];
  const PER_BURST = coarse ? 7 : 10;
  const MAX = coarse ? 28 : 45;
  const SKIP = "a,button,input,textarea,select,label,summary,details,dialog,form,[role=button],[role=dialog],.site-header,.mobile-menu,.wa-fab,.mobile-cta,.menu-toggle,[data-no-sparkle]";

  let canvas = null, ctx = null, dpr = 1, raf = 0, last = 0;
  const cells = [];

  const setup = () => {
    canvas = document.createElement("canvas");
    canvas.className = "cell-canvas";
    canvas.setAttribute("aria-hidden", "true");
    Object.assign(canvas.style, {
      position: "fixed", inset: "0", width: "100vw", height: "100vh",
      pointerEvents: "none", zIndex: "55",
    });
    document.body.appendChild(canvas);
    ctx = canvas.getContext("2d");
    resize();
    window.addEventListener("resize", resize, { passive: true });
  };

  const resize = () => {
    if (!canvas) return;
    dpr = Math.min(window.devicePixelRatio || 1, coarse ? 1.5 : 2);
    canvas.width = Math.round(window.innerWidth * dpr);
    canvas.height = Math.round(window.innerHeight * dpr);
  };

  const rand = (a, b) => a + Math.random() * (b - a);

  const burst = (x, y) => {
    if (!canvas) setup();
    for (let i = 0; i < PER_BURST; i++) {
      if (cells.length >= MAX) cells.shift();
      const ang = (i / PER_BURST) * Math.PI * 2 + rand(-0.4, 0.4);
      const speed = rand(28, coarse ? 80 : 110);
      const r = rand(coarse ? 5 : 6, coarse ? 11 : 14);
      // irregular outline: a few harmonics so each cell is a slightly different organic shape
      const wob = [rand(0.04, 0.1), rand(0, Math.PI * 2), rand(0.02, 0.06), rand(0, Math.PI * 2)];
      cells.push({
        x, y, r,
        vx: Math.cos(ang) * speed,
        vy: Math.sin(ang) * speed,
        rot: rand(0, Math.PI * 2),
        spin: rand(-0.6, 0.6),
        life: 0,
        ttl: rand(1.3, 1.9),
        phase: rand(0, Math.PI * 2),
        wob,
        nx: rand(-0.25, 0.25), ny: rand(-0.25, 0.25), // nucleus offset
        tint: TINTS[(Math.random() * TINTS.length) | 0],
      });
    }
    if (!raf) { last = performance.now(); raf = requestAnimationFrame(tick); }
  };

  const cellPath = (c, rr, t) => {
    ctx.beginPath();
    const steps = 28;
    for (let k = 0; k <= steps; k++) {
      const a = (k / steps) * Math.PI * 2;
      const d = 1 + c.wob[0] * Math.sin(3 * a + c.wob[1] + t * 1.6) + c.wob[2] * Math.sin(5 * a + c.wob[3] - t * 1.1);
      const px = Math.cos(a) * rr * d, py = Math.sin(a) * rr * d;
      k ? ctx.lineTo(px, py) : ctx.moveTo(px, py);
    }
    ctx.closePath();
  };

  const tick = (now) => {
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    for (let i = cells.length - 1; i >= 0; i--) {
      const c = cells[i];
      c.life += dt;
      if (c.life >= c.ttl) { cells.splice(i, 1); continue; }
      const drag = Math.pow(0.12, dt);
      c.vx *= drag;
      c.vy = c.vy * drag - 18 * dt; // gentle buoyancy: cells float upwards
      c.x += c.vx * dt + Math.sin(c.life * 2 + c.phase) * 0.15;
      c.y += c.vy * dt;
      c.rot += c.spin * dt;
      const t = c.life / c.ttl;
      // ease in quickly, fade out slowly
      const alpha = Math.min(1, c.life / 0.15) * (1 - t) * (1 - t * 0.5);
      const grow = 0.55 + 0.45 * Math.min(1, c.life / 0.35);
      const rr = c.r * grow * dpr;
      ctx.setTransform(1, 0, 0, 1, c.x * dpr, c.y * dpr);
      ctx.rotate(c.rot);

      // cytoplasm: soft radial fill, brighter at the rim like a cell under a microscope
      const g = ctx.createRadialGradient(0, 0, rr * 0.1, 0, 0, rr * 1.05);
      g.addColorStop(0, `rgba(${c.tint.c},${0.10 * alpha})`);
      g.addColorStop(0.75, `rgba(${c.tint.c},${0.20 * alpha})`);
      g.addColorStop(1, `rgba(${c.tint.c},${0.32 * alpha})`);
      cellPath(c, rr, c.life);
      ctx.fillStyle = g;
      ctx.fill();
      // membrane
      ctx.lineWidth = Math.max(0.8, rr * 0.09);
      ctx.strokeStyle = `rgba(${c.tint.m},${0.75 * alpha})`;
      ctx.stroke();
      // nucleus with a tiny nucleolus
      const nr = rr * 0.32;
      ctx.beginPath();
      ctx.ellipse(c.nx * rr, c.ny * rr, nr, nr * 0.82, 0.4, 0, Math.PI * 2);
      ctx.fillStyle = `rgba(${c.tint.n},${0.55 * alpha})`;
      ctx.fill();
      ctx.beginPath();
      ctx.arc(c.nx * rr + nr * 0.25, c.ny * rr - nr * 0.2, nr * 0.28, 0, Math.PI * 2);
      ctx.fillStyle = `rgba(255,255,255,${0.45 * alpha})`;
      ctx.fill();
      // small specular highlight on the membrane
      ctx.beginPath();
      ctx.arc(-rr * 0.45, -rr * 0.45, rr * 0.14, 0, Math.PI * 2);
      ctx.fillStyle = `rgba(255,255,255,${0.35 * alpha})`;
      ctx.fill();
    }
    if (cells.length) raf = requestAnimationFrame(tick);
    else { raf = 0; ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.clearRect(0, 0, canvas.width, canvas.height); }
  };

  document.addEventListener("pointerdown", (e) => {
    if (reduced.matches || e.button > 0) return;
    const t = e.target;
    if (t && t.closest && t.closest(SKIP)) return;
    burst(e.clientX, e.clientY);
    const shi = window.SHI;
    if (shi && typeof shi.ripple === "function") {
      try { shi.ripple(e.clientX / window.innerWidth, e.clientY / window.innerHeight); } catch (_) {}
    }
  }, { passive: true });

  document.addEventListener("visibilitychange", () => {
    if (document.hidden && raf) { cancelAnimationFrame(raf); raf = 0; cells.length = 0; if (ctx) ctx.clearRect(0, 0, canvas.width, canvas.height); }
  });
})();
