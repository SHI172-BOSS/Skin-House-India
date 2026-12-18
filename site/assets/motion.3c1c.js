/* Skin House India — scroll choreography (source). Built to /public/assets/motion.<hash>.js by src/build-pages.mjs.
 * Loaded by site.js after first paint, only when prefers-reduced-motion is not set and after
 * GSAP + ScrollTrigger + Lenis (vendored in /assets/vendor/) have loaded.
 */
(() => {
  "use strict";
  const { gsap, ScrollTrigger, Lenis } = window;
  if (!gsap || !ScrollTrigger) return;
  gsap.registerPlugin(ScrollTrigger);
  const shi = (window.SHI = window.SHI || {});
  const root = document.documentElement;
  root.classList.add("gsap-on");

  /* ---------- Lenis smooth scrolling, driven by the GSAP ticker ---------- */
  if (Lenis && !matchMedia("(pointer: coarse)").matches) {
    const headerH = () => (document.querySelector(".site-header") || { offsetHeight: 72 }).offsetHeight;
    const lenis = new Lenis({ lerp: 0.1, wheelMultiplier: 1, anchors: { offset: -(headerH() + 12) }, autoRaf: false });
    shi.lenis = lenis;
    if (root.classList.contains("is-locked")) lenis.stop();
    lenis.on("scroll", ScrollTrigger.update);
    gsap.ticker.add((t) => lenis.raf(t * 1000));
    gsap.ticker.lagSmoothing(0);
    // Marquee speeds up with scroll velocity.
    const marquees = [...document.querySelectorAll("[data-marquee]")];
    if (marquees.length) {
      lenis.on("scroll", ({ velocity }) => {
        const rate = 1 + Math.min(Math.abs(velocity) / 12, 3.5);
        marquees.forEach((m) => m.getAnimations && m.getAnimations().forEach((a) => { a.playbackRate = velocity < 0 ? -rate : rate; }));
      });
    }
  }
  shi.refresh = () => ScrollTrigger.refresh();

  const mm = gsap.matchMedia();

  /* ---------- Hero: content drifts up and fades as the 3D scene takes over (desktop only;
     on phones the hero text stays fully sharp and visible while scrolling) ---------- */
  const heroContent = document.querySelector("[data-hero-content]");
  const phone = matchMedia("(max-width: 767px), (pointer: coarse)").matches;
  if (heroContent && !phone) {
    gsap.to(heroContent, {
      yPercent: -14, opacity: 0.1, ease: "none",
      scrollTrigger: { trigger: "[data-hero]", start: "top top", end: "bottom 15%", scrub: true },
    });
  }
  const cue = document.querySelector(".scroll-cue");
  if (cue) gsap.to(cue, { opacity: 0, scrollTrigger: { trigger: "[data-hero]", start: "top top", end: "20% top", scrub: true } });

  /* ---------- Clip-path wipes for feature panels ---------- */
  gsap.utils.toArray(".wipe").forEach((el) => {
    gsap.fromTo(el,
      { clipPath: "inset(12% 8% 12% 8% round 48px)", opacity: 0.35, scale: 0.96 },
      { clipPath: "inset(0% 0% 0% 0% round 28px)", opacity: 1, scale: 1, ease: "power2.out",
        scrollTrigger: { trigger: el, start: "top 92%", end: "top 45%", scrub: 0.6 } });
  });

  /* ---------- Parallax layers ---------- */
  gsap.utils.toArray("[data-parallax]").forEach((el) => {
    const f = parseFloat(el.dataset.parallax) || 0.2;
    gsap.fromTo(el, { yPercent: -50 * f }, { yPercent: 50 * f, ease: "none",
      scrollTrigger: { trigger: el.parentElement, start: "top bottom", end: "bottom top", scrub: true } });
  });
  gsap.utils.toArray(".section-head .eyebrow").forEach((el) => {
    gsap.fromTo(el, { letterSpacing: "0.32em" }, { letterSpacing: "0.16em", ease: "power2.out",
      scrollTrigger: { trigger: el, start: "top 95%", end: "top 60%", scrub: true } });
  });

  /* ---------- Grids: subtle depth parallax per column ---------- */
  mm.add("(min-width: 900px)", () => {
    gsap.utils.toArray(".grid--3, .grid--4").forEach((grid) => {
      [...grid.children].forEach((card, i) => {
        const d = (i % 3) - 1;
        if (!d) return;
        // Tween a CSS variable (not transform) so it composes with the cards' 3D tilt.
        gsap.fromTo(card, { "--py": `${30 * d}px` }, { "--py": `${-30 * d}px`, ease: "none",
          scrollTrigger: { trigger: grid, start: "top bottom", end: "bottom top", scrub: true } });
      });
    });
  });

  /* ---------- How it works: pinned on desktop, steps light up along a progress line ---------- */
  document.querySelectorAll("[data-steps]").forEach((wrap) => {
    const section = wrap.closest("section");
    const bar = wrap.querySelector("[data-steps-bar]");
    const items = [...wrap.querySelectorAll("[data-step]")];

    mm.add("(min-width: 900px) and (min-height: 640px)", () => {
      gsap.set(items, { opacity: 0.22, y: 40 });
      gsap.set(bar, { scaleX: 0 });
      const tl = gsap.timeline({
        defaults: { ease: "power2.out" },
        scrollTrigger: { trigger: section, start: "top top", end: `+=${items.length * 55}%`, pin: true, scrub: 0.7, anticipatePin: 1 },
      });
      items.forEach((it, i) => {
        tl.to(bar, { scaleX: (i + 1) / items.length, duration: 1, ease: "none" }, i)
          .to(it, { opacity: 1, y: 0, duration: 0.7 }, i + 0.15)
          .add(() => items.forEach((x, j) => x.classList.toggle("is-active", j <= i)), i + 0.3);
      });
      tl.to({}, { duration: 0.4 });
      return () => items.forEach((x) => x.classList.remove("is-active"));
    });

    mm.add("(max-width: 899px), (max-height: 639px)", () => {
      gsap.set(bar, { scaleY: 0 });
      gsap.to(bar, { scaleY: 1, ease: "none", scrollTrigger: { trigger: wrap, start: "top 75%", end: "bottom 60%", scrub: true } });
      items.forEach((it) => {
        gsap.fromTo(it, { opacity: 0, y: 36 }, { opacity: 1, y: 0, duration: 0.9, ease: "power3.out",
          scrollTrigger: { trigger: it, start: "top 85%", toggleActions: "play none none reverse", onEnter: () => it.classList.add("is-active"), onLeaveBack: () => it.classList.remove("is-active") } });
      });
    });
  });

  /* ---------- Footer rise ---------- */
  const footer = document.querySelector(".site-footer .container");
  if (footer) {
    gsap.from(footer, { y: 60, opacity: 0, ease: "power2.out", scrollTrigger: { trigger: ".site-footer", start: "top 95%", end: "top 55%", scrub: true } });
  }

  // Layout can shift after web fonts load; recompute trigger positions.
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(() => ScrollTrigger.refresh());
  addEventListener("load", () => ScrollTrigger.refresh(), { once: true });
})();
