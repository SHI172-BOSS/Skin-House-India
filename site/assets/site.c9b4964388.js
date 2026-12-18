/* Skin House India — core site script (source). Built to /public/assets/site.<hash>.js by src/build-pages.mjs.
 *
 * Everything essential (menu, enquiry form, FAQ, reveals) works from this file alone. After first paint it
 * lazy-loads the WebGL background (gl.<hash>.js) and, when motion is allowed, GSAP + ScrollTrigger + Lenis
 * followed by motion.<hash>.js for the scroll-driven choreography.
 */
(() => {
  "use strict";

  const ASSETS = {"gl":"/assets/gl.696e5bcf01.js","motion":"/assets/motion.b058b263de.js","gsap":"/assets/vendor/gsap-3.15.1.min.js","scrollTrigger":"/assets/vendor/ScrollTrigger-3.15.1.min.js","lenis":"/assets/vendor/lenis-1.3.30.min.js"}; // replaced at build time with the fingerprinted bundle + vendor URLs
  const WHATSAPP_URL = "https://wa.me/918849186404";
  const FORM_ENDPOINT = "/__forms.html";

  const root = document.documentElement;
  root.classList.add("js");
  const reducedMQ = window.matchMedia("(prefers-reduced-motion: reduce)");
  const fineMQ = window.matchMedia("(hover: hover) and (pointer: fine)");
  const motionOK = () => !reducedMQ.matches;
  const shi = (window.SHI = window.SHI || {}); // shared with motion.js (lenis instance etc.)
  const lockScroll = (on) => {
    if (shi.lenis) on ? shi.lenis.stop() : shi.lenis.start();
    root.classList.toggle("is-locked", on);
  };

  /* ---------- Header state ---------- */
  const header = document.querySelector(".site-header");
  const onScroll = () => header && header.classList.toggle("is-scrolled", window.scrollY > 24);
  onScroll();
  addEventListener("scroll", onScroll, { passive: true });

  /* ---------- Mobile menu (animated panel) ---------- */
  const toggle = document.querySelector(".menu-toggle");
  const menu = document.getElementById("mobile-menu");
  if (toggle && menu) {
    let closeTimer = 0;
    const setOpen = (open) => {
      clearTimeout(closeTimer);
      toggle.setAttribute("aria-expanded", String(open));
      toggle.setAttribute("aria-label", open ? "Close menu" : "Open menu");
      header.classList.toggle("menu-open", open);
      if (open) {
        menu.hidden = false;
        requestAnimationFrame(() => requestAnimationFrame(() => menu.classList.add("is-open")));
      } else {
        menu.classList.remove("is-open");
        closeTimer = setTimeout(() => { menu.hidden = true; }, motionOK() ? 520 : 0);
      }
      lockScroll(open);
    };
    toggle.addEventListener("click", () => setOpen(toggle.getAttribute("aria-expanded") !== "true"));
    menu.addEventListener("click", (e) => { if (e.target.closest("a, button")) setOpen(false); });
    document.addEventListener("keydown", (e) => {
      if (e.key === "Escape" && toggle.getAttribute("aria-expanded") === "true") { setOpen(false); toggle.focus(); }
    });
    window.matchMedia("(min-width: 960px)").addEventListener("change", (e) => { if (e.matches && toggle.getAttribute("aria-expanded") === "true") setOpen(false); });
  }

  /* ---------- Enquiry dialog (Netlify form "contact-inquiry") ---------- */
  const dialog = document.getElementById("enquiry");
  if (dialog && typeof dialog.showModal === "function") {
    const form = dialog.querySelector("form");
    const success = dialog.querySelector(".enquiry__success");
    const title = dialog.querySelector("[data-enquiry-title]");
    const intro = dialog.querySelector("[data-enquiry-intro]");
    const concernField = dialog.querySelector("[data-field='concern']");
    const concern = form.elements.concern;
    const cityLabel = dialog.querySelector("[data-city-label]");
    const inquiryLabel = dialog.querySelector("[data-inquiry-label]");
    const status = form.querySelector(".form-status");
    const submit = form.querySelector("[type='submit']");
    const submitLabel = submit.querySelector("span") || submit;
    let opener = null;

    const copy = {
      patient: {
        title: "Book a consultation",
        intro: "Share a few details and our team will connect you with a verified dermatologist and confirm the fee before you book.",
        city: "City",
        inquiry: "Anything else we should know?",
      },
      dermatologist: {
        title: "Onboard your practice",
        intro: "Tell us about your practice and our team will reach out to walk you through verification and onboarding.",
        city: "Practice city",
        inquiry: "About your practice",
      },
    };

    const open = (audience, tier, price) => {
      const a = audience === "dermatologist" ? "dermatologist" : "patient";
      const c = copy[a];
      form.hidden = false;
      success.hidden = true;
      success.classList.remove("is-shown");
      form.elements.audience.value = a;
      form.elements.tier.value = tier || "";
      title.textContent = tier ? `Start with the ${tier} partnership` : c.title;
      intro.textContent = tier ? `${price}. Leave your details and we'll set up your onboarding call.` : c.intro;
      cityLabel.textContent = c.city;
      inquiryLabel.textContent = c.inquiry;
      const isPatient = a === "patient";
      concernField.hidden = !isPatient;
      concern.disabled = !isPatient;
      concern.required = isPatient;
      if (tier && !form.elements.inquiry.value) {
        form.elements.inquiry.value = `I'm interested in the ${tier} partnership (${price}).`;
      }
      status.textContent = "";
      status.removeAttribute("data-state");
      dialog.classList.remove("is-closing");
      dialog.showModal();
      lockScroll(true);
      form.elements.name.focus();
    };

    const close = () => {
      if (!dialog.open) return;
      if (!motionOK()) { dialog.close(); return; }
      dialog.classList.add("is-closing");
      setTimeout(() => { dialog.classList.remove("is-closing"); dialog.close(); }, 260);
    };

    document.addEventListener("click", (e) => {
      const trigger = e.target.closest("[data-open-enquiry]");
      if (!trigger) return;
      e.preventDefault();
      opener = trigger;
      open(trigger.dataset.openEnquiry, trigger.dataset.tier, trigger.dataset.price);
    });
    dialog.querySelectorAll("[data-close-enquiry]").forEach((b) => b.addEventListener("click", close));
    dialog.addEventListener("click", (e) => { if (e.target === dialog) close(); });
    dialog.addEventListener("cancel", (e) => { e.preventDefault(); close(); });
    dialog.addEventListener("close", () => { lockScroll(false); if (opener) opener.focus(); });

    form.addEventListener("submit", async (e) => {
      e.preventDefault();
      if (!form.reportValidity()) return;
      submit.disabled = true;
      const label = submitLabel.textContent;
      submitLabel.textContent = "Sending…";
      submit.classList.add("is-loading");
      status.textContent = "";
      status.removeAttribute("data-state");
      try {
        const res = await fetch(FORM_ENDPOINT, {
          method: "POST",
          headers: { "Content-Type": "application/x-www-form-urlencoded" },
          body: new URLSearchParams(new FormData(form)).toString(),
        });
        if (!res.ok) throw new Error(String(res.status));
        form.reset();
        form.hidden = true;
        success.hidden = false;
        requestAnimationFrame(() => success.classList.add("is-shown"));
        success.querySelector("h2").focus();
      } catch {
        status.dataset.state = "error";
        status.innerHTML = `Sorry, your enquiry could not be sent. Please try again or <a href="${WHATSAPP_URL}" target="_blank" rel="noopener">message us on WhatsApp</a>.`;
      } finally {
        submit.disabled = false;
        submit.classList.remove("is-loading");
        submitLabel.textContent = label;
      }
    });
  }

  /* ---------- FAQ accordion with smooth height ---------- */
  document.querySelectorAll(".faq details").forEach((d) => {
    const summary = d.querySelector("summary");
    const body = d.querySelector(".faq__a");
    let anim = null;
    summary.addEventListener("click", (e) => {
      if (!motionOK() || !body.animate) return;
      e.preventDefault();
      if (anim) anim.cancel();
      const opening = !d.open;
      const from = d.open ? body.offsetHeight : 0;
      if (opening) d.open = true;
      d.classList.toggle("is-open", opening);
      const to = opening ? body.scrollHeight : 0;
      body.style.overflow = "hidden";
      anim = body.animate(
        [{ height: `${from}px`, opacity: opening ? 0 : 1 }, { height: `${to}px`, opacity: opening ? 1 : 0 }],
        { duration: 460, easing: "cubic-bezier(.22,1,.36,1)" },
      );
      anim.onfinish = () => {
        anim = null;
        body.style.overflow = "";
        if (!opening) d.open = false;
        if (shi.refresh) shi.refresh();
      };
    });
    d.classList.toggle("is-open", d.open);
  });

  /* ---------- Scroll reveals (CSS transitions, no library needed) ---------- */
  const reveals = document.querySelectorAll(".reveal, .section-head .split, .split-in");
  if ("IntersectionObserver" in window && motionOK()) {
    root.classList.add("io");
    const io = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) { entry.target.classList.add("is-visible"); io.unobserve(entry.target); }
      });
    }, { rootMargin: "0px 0px -10% 0px", threshold: 0.12 });
    reveals.forEach((el) => io.observe(el));
    document.querySelectorAll("h2.split").forEach((el) => { if (!el.closest(".section-head")) io.observe(el); });
  } else {
    reveals.forEach((el) => el.classList.add("is-visible"));
  }

  /* ---------- Counters ---------- */
  const counters = document.querySelectorAll("[data-count]");
  if (counters.length && "IntersectionObserver" in window && motionOK()) {
    const run = (el) => {
      const end = Number(el.dataset.count);
      const t0 = performance.now(), dur = 1600;
      const tick = (now) => {
        const p = Math.min(1, (now - t0) / dur);
        el.textContent = String(Math.round(end * (1 - Math.pow(1 - p, 4))));
        if (p < 1) requestAnimationFrame(tick);
      };
      requestAnimationFrame(tick);
    };
    const io = new IntersectionObserver((entries) => entries.forEach((e) => {
      if (e.isIntersecting) { io.unobserve(e.target); run(e.target); }
    }), { threshold: 0.6 });
    counters.forEach((el) => { if (Number(el.dataset.count) > 0) { el.textContent = "0"; io.observe(el); } });
  }

  /* ---------- Pointer effects (desktop only): magnetic buttons, glow hover, 3D tilt, cursor glow ---------- */
  if (fineMQ.matches && motionOK()) {
    root.classList.add("has-pointer-fx");
    document.querySelectorAll(".btn, .wa-fab").forEach((b) => {
      b.addEventListener("pointermove", (e) => {
        const r = b.getBoundingClientRect();
        const x = e.clientX - r.left, y = e.clientY - r.top;
        b.style.setProperty("--mx", `${x}px`);
        b.style.setProperty("--my", `${y}px`);
        b.style.setProperty("--tx", `${((x - r.width / 2) * 0.22).toFixed(1)}px`);
        b.style.setProperty("--ty", `${((y - r.height / 2) * 0.32).toFixed(1)}px`);
      });
      b.addEventListener("pointerleave", () => { b.style.setProperty("--tx", "0px"); b.style.setProperty("--ty", "0px"); });
    });
    document.querySelectorAll(".tilt").forEach((c) => {
      let raf = 0;
      c.addEventListener("pointermove", (e) => {
        cancelAnimationFrame(raf);
        raf = requestAnimationFrame(() => {
          const r = c.getBoundingClientRect();
          const px = (e.clientX - r.left) / r.width, py = (e.clientY - r.top) / r.height;
          c.style.setProperty("--rx", `${((0.5 - py) * 7).toFixed(2)}deg`);
          c.style.setProperty("--ry", `${((px - 0.5) * 9).toFixed(2)}deg`);
          c.style.setProperty("--gx", `${(px * 100).toFixed(1)}%`);
          c.style.setProperty("--gy", `${(py * 100).toFixed(1)}%`);
        });
      });
      c.addEventListener("pointerleave", () => {
        cancelAnimationFrame(raf);
        c.style.setProperty("--rx", "0deg");
        c.style.setProperty("--ry", "0deg");
      });
    });
    const glow = document.querySelector(".cursor-glow");
    if (glow) {
      let x = innerWidth / 2, y = innerHeight / 2, gx = x, gy = y, active = false, raf = 0;
      const loop = () => {
        gx += (x - gx) * 0.16; gy += (y - gy) * 0.16;
        glow.style.transform = `translate3d(${gx.toFixed(1)}px, ${gy.toFixed(1)}px, 0)`;
        raf = Math.abs(x - gx) + Math.abs(y - gy) > 0.3 ? requestAnimationFrame(loop) : 0;
      };
      addEventListener("pointermove", (e) => {
        x = e.clientX; y = e.clientY;
        if (!active) { active = true; glow.classList.add("is-active"); }
        glow.classList.toggle("is-hover", Boolean(e.target.closest && e.target.closest("a, button, summary, .tilt")));
        if (!raf) raf = requestAnimationFrame(loop);
      }, { passive: true });
      document.addEventListener("pointerleave", () => { active = false; glow.classList.remove("is-active"); });
    }
  }

  /* ---------- Page transitions ----------
   * Browsers with cross-document View Transitions use the CSS @view-transition rules.
   * Others get a gradient wipe: cover the page, navigate, and the next page's head script uncovers it. */
  if (!("CSSViewTransitionRule" in window)) {
    const wipe = document.querySelector(".page-wipe");
    document.addEventListener("click", (e) => {
      if (!motionOK() || !wipe || e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      const a = e.target.closest("a[href]");
      if (!a || a.target || a.hasAttribute("download") || a.hasAttribute("data-open-enquiry")) return;
      const url = new URL(a.href, location.href);
      if (url.origin !== location.origin || (url.pathname === location.pathname && url.hash) || url.pathname === location.pathname) return;
      e.preventDefault();
      try { sessionStorage.setItem("shi-wipe", "1"); } catch {}
      root.classList.add("wipe-out");
      setTimeout(() => { location.href = url.href; }, 560);
    });
    addEventListener("pageshow", (e) => { if (e.persisted) root.classList.remove("wipe-out", "wipe-in"); });
  }

  /* ---------- Lazy loaders (after first paint) ---------- */
  const loadScript = (src) => new Promise((resolve, reject) => {
    const s = document.createElement("script");
    s.src = src; s.async = true; s.onload = resolve; s.onerror = reject;
    document.head.appendChild(s);
  });

  let glApi = null;
  const startGL = () => {
    const canvas = document.querySelector(".gl-canvas");
    if (!canvas || !ASSETS.gl) return;
    import(ASSETS.gl)
      .then((m) => { glApi = m.start(canvas, { reduced: reducedMQ.matches }); })
      .catch(() => {});
  };

  const startMotion = () => {
    if (!motionOK() || !ASSETS.motion) return;
    loadScript(ASSETS.gsap)
      .then(() => Promise.all([loadScript(ASSETS.scrollTrigger), loadScript(ASSETS.lenis)]))
      .then(() => loadScript(ASSETS.motion))
      .catch(() => {});
  };

  reducedMQ.addEventListener("change", (e) => { if (glApi) glApi.setReduced(e.matches); });

  // The hero text reveal is pure CSS and starts at first paint. WebGL shader compilation and the GSAP bundles
  // wait until that reveal has finished (~1.2s), so they never compete with it for the main thread.
  const afterPaint = () => {
    const wait = Math.max(0, 1250 - performance.now());
    requestAnimationFrame(() => setTimeout(() => {
      startGL();
      ("requestIdleCallback" in window ? requestIdleCallback : (f) => setTimeout(f, 120))(startMotion, { timeout: 1500 });
    }, wait));
  };
  if (document.readyState === "complete") afterPaint();
  else addEventListener("load", afterPaint, { once: true });
})();
