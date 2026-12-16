/* Skin House India: glitter burst on tap/click.
 * Tap or click anywhere that isn't a button, link or form field and a short burst of
 * aqua, rose and gold sparkles twinkles out from that point and fades within about a second.
 * Runs on a fixed 2D canvas that ignores pointer events, so it never blocks taps or scrolling.
 * Disabled when the visitor prefers reduced motion.
 */
(() => {
  "use strict";
  const reduced = window.matchMedia("(prefers-reduced-motion: reduce)");
  const coarse = window.matchMedia("(pointer: coarse)").matches || window.innerWidth < 768;
  const COLORS = ["#7ff2df", "#a8fff0", "#f5a9c4", "#ffc7d9", "#f3cf7a", "#ffe6a8", "#ffffff"];
  const PER_BURST = coarse ? 18 : 32;
  const MAX = coarse ? 70 : 160;
  const SKIP = "a,button,input,textarea,select,label,summary,details,dialog,form,[role=button],[role=dialog],.site-header,.mobile-menu,.wa-fab,.mobile-cta,.menu-toggle,[data-no-sparkle]";

  let canvas = null, ctx = null, dpr = 1, raf = 0, last = 0;
  const parts = [];

  const setup = () => {
    canvas = document.createElement("canvas");
    canvas.className = "sparkle-canvas";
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
      if (parts.length >= MAX) parts.shift();
      const ang = rand(0, Math.PI * 2);
      const speed = rand(60, coarse ? 260 : 340);
      parts.push({
        x, y,
        vx: Math.cos(ang) * speed,
        vy: Math.sin(ang) * speed - rand(20, 80),
        size: rand(2.2, coarse ? 5 : 6.5),
        rot: rand(0, Math.PI),
        spin: rand(-6, 6),
        life: 0,
        ttl: rand(0.75, 1.2),
        tw: rand(10, 22),
        color: COLORS[(Math.random() * COLORS.length) | 0],
        star: Math.random() < 0.55,
      });
    }
    if (!raf) { last = performance.now(); raf = requestAnimationFrame(tick); }
  };

  const drawStar = (s) => {
    // four-point sparkle
    ctx.beginPath();
    ctx.moveTo(0, -s);
    ctx.quadraticCurveTo(s * 0.18, -s * 0.18, s, 0);
    ctx.quadraticCurveTo(s * 0.18, s * 0.18, 0, s);
    ctx.quadraticCurveTo(-s * 0.18, s * 0.18, -s, 0);
    ctx.quadraticCurveTo(-s * 0.18, -s * 0.18, 0, -s);
    ctx.fill();
  };

  const tick = (now) => {
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.globalCompositeOperation = "lighter";
    for (let i = parts.length - 1; i >= 0; i--) {
      const p = parts[i];
      p.life += dt;
      if (p.life >= p.ttl) { parts.splice(i, 1); continue; }
      const drag = Math.pow(0.04, dt);
      p.vx *= drag; p.vy = p.vy * drag + 140 * dt;
      p.x += p.vx * dt; p.y += p.vy * dt;
      p.rot += p.spin * dt;
      const t = p.life / p.ttl;
      const twinkle = 0.55 + 0.45 * Math.sin(p.life * p.tw);
      const alpha = (1 - t) * (1 - t) * twinkle;
      const s = p.size * (0.6 + 0.6 * twinkle) * (1 - t * 0.4) * dpr;
      ctx.setTransform(1, 0, 0, 1, p.x * dpr, p.y * dpr);
      ctx.rotate(p.rot);
      ctx.globalAlpha = alpha;
      ctx.fillStyle = p.color;
      ctx.shadowColor = p.color;
      ctx.shadowBlur = s * 2.2;
      if (p.star) drawStar(s * 1.6);
      else { ctx.fillRect(-s / 2, -s / 2, s, s); }
    }
    ctx.globalAlpha = 1;
    ctx.shadowBlur = 0;
    if (parts.length) raf = requestAnimationFrame(tick);
    else { raf = 0; ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.clearRect(0, 0, canvas.width, canvas.height); }
  };

  document.addEventListener("pointerdown", (e) => {
    if (reduced.matches || e.button > 0) return;
    const t = e.target;
    if (t && t.closest && t.closest(SKIP)) return;
    burst(e.clientX, e.clientY);
    // let the WebGL ribbons react too, if the scene exposes a hook
    const shi = window.SHI;
    if (shi && typeof shi.ripple === "function") {
      try { shi.ripple(e.clientX / window.innerWidth, e.clientY / window.innerHeight); } catch (_) {}
    }
  }, { passive: true });

  document.addEventListener("visibilitychange", () => {
    if (document.hidden && raf) { cancelAnimationFrame(raf); raf = 0; parts.length = 0; if (ctx) ctx.clearRect(0, 0, canvas.width, canvas.height); }
  });
})();
