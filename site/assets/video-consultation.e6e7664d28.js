/* Skin House India — /video-consultation only: doctor directory + booking flow (date → time → details).
 * Built to /public/assets/video-consultation.<hash>.js by src/build-pages.mjs and loaded on this page only.
 *
 * DOCTORS is the single list of bookable doctors. build-pages.mjs reads the same array at build time to
 * pre-render the cards (so they show without JS), so add a doctor by appending an entry and rebuilding.
 * Availability is placeholder data: edit `slots` per doctor. All times are India Standard Time.
 *
 * Submissions go to the Netlify form "video-consultation-booking" (static skeleton in the page HTML).
 */
(() => {
  "use strict";

  /* DOCTORS:START — plain data only (no functions/variables); build-pages.mjs evaluates this literal. */
  const DOCTORS = [
    {
      id: "vinod-dudhwal",
      name: "Dr. Vinod Dudhwal",
      initials: "VD",
      role: "Founding Member",
      photo: "/images/doctors/vinod-dudhwal.jpg",
      registrationNo: "", // shown on the card only when filled in
      slots: {
        slotMinutes: 20,
        daysAhead: 14,
        // Opening hours per weekday, IST, as [start, end) ranges. An empty list means closed.
        weekly: {
          mon: [["10:00", "13:00"], ["17:00", "20:00"]],
          tue: [["10:00", "13:00"], ["17:00", "20:00"]],
          wed: [["10:00", "13:00"], ["17:00", "20:00"]],
          thu: [["10:00", "13:00"], ["17:00", "20:00"]],
          fri: [["10:00", "13:00"], ["17:00", "20:00"]],
          sat: [["10:00", "13:00"], ["17:00", "20:00"]],
          sun: [],
        },
        closedDates: [], // e.g. "2026-12-25" (IST calendar dates)
      },
    },
  ];
  /* DOCTORS:END */

  const FORM_NAME = "video-consultation-booking";
  const FORM_ENDPOINT = "/";
  const TZ = "Asia/Kolkata";
  const TZ_LABEL = "IST (Asia/Kolkata, UTC+05:30)";
  const WHATSAPP_URL = "https://wa.me/918849186404";
  const MAX_PHOTOS = 3;
  const MAX_PHOTO_BYTES = 5 * 1024 * 1024;
  const MAX_UPLOAD_BYTES = 7.5 * 1024 * 1024; // Netlify Forms accepts up to 8 MB per submission
  const DAY_KEYS = ["sun", "mon", "tue", "wed", "thu", "fri", "sat"];
  const WEEKDAY_SHORT = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
  const WEEKDAY_LONG = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
  const MONTH_SHORT = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
  const MONTH_LONG = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];

  const dialog = document.getElementById("vc-booking");
  const grid = document.querySelector("[data-vc-grid]");
  if (!dialog || !grid || typeof dialog.showModal !== "function") return;

  const root = document.documentElement;
  const $ = (sel, el = dialog) => el.querySelector(sel);
  const pad = (n) => String(n).padStart(2, "0");
  const toMin = (hhmm) => { const [h, m] = hhmm.split(":").map(Number); return h * 60 + m; };
  const fmtTime = (min) => {
    const h = Math.floor(min / 60), m = min % 60;
    return `${((h + 11) % 12) + 1}:${pad(m)} ${h < 12 ? "AM" : "PM"}`;
  };

  /* ---------- Time in India, whatever the visitor's own time zone ---------- */
  const nowInIndia = () => {
    const parts = {};
    new Intl.DateTimeFormat("en-GB", { timeZone: TZ, year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", hourCycle: "h23" })
      .formatToParts(new Date())
      .forEach((p) => { parts[p.type] = p.value; });
    return { y: +parts.year, m: +parts.month, d: +parts.day, min: (+parts.hour % 24) * 60 + +parts.minute };
  };

  /** Calendar days (IST) from today, each with its open slots. Pure date maths in UTC so no local offset applies. */
  const buildDays = (doc) => {
    const now = nowInIndia();
    const cfg = doc.slots;
    const days = [];
    for (let i = 0; i < (cfg.daysAhead || 14); i++) {
      const dt = new Date(Date.UTC(now.y, now.m - 1, now.d + i));
      const iso = `${dt.getUTCFullYear()}-${pad(dt.getUTCMonth() + 1)}-${pad(dt.getUTCDate())}`;
      const wd = dt.getUTCDay();
      const ranges = (cfg.closedDates || []).includes(iso) ? [] : cfg.weekly[DAY_KEYS[wd]] || [];
      const slots = [];
      ranges.forEach(([from, to]) => {
        for (let t = toMin(from); t + cfg.slotMinutes <= toMin(to); t += cfg.slotMinutes) {
          if (i === 0 && t <= now.min) continue; // already started today
          slots.push(t);
        }
      });
      days.push({ iso, wd, day: dt.getUTCDate(), month: dt.getUTCMonth(), year: dt.getUTCFullYear(), closed: ranges.length === 0, slots, today: i === 0 });
    }
    return days;
  };
  const longDate = (d) => `${WEEKDAY_LONG[d.wd]}, ${d.day} ${MONTH_LONG[d.month]} ${d.year}`;
  const slotStillOpen = (doc, iso, min) => {
    const day = buildDays(doc).find((d) => d.iso === iso);
    return Boolean(day && day.slots.includes(min));
  };

  /* ---------- Cards: turn the no-JS WhatsApp links into dialog buttons ---------- */
  grid.querySelectorAll("[data-book]").forEach((link) => {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = link.className;
    btn.dataset.book = link.dataset.book;
    btn.innerHTML = link.innerHTML;
    if (link.getAttribute("aria-label")) btn.setAttribute("aria-label", link.getAttribute("aria-label"));
    link.replaceWith(btn);
  });
  // Initials fallback if a photo fails to load.
  grid.querySelectorAll(".vc-photo img").forEach((img) => {
    const fallback = () => {
      const box = img.closest(".vc-photo");
      const doc = DOCTORS.find((d) => d.id === box.dataset.doctor);
      box.classList.add("vc-photo--initials");
      box.setAttribute("role", "img");
      box.setAttribute("aria-label", doc ? doc.name : "Doctor");
      box.innerHTML = `<span aria-hidden="true">${doc ? doc.initials : ""}</span>`;
    };
    if (img.complete && img.naturalWidth === 0) fallback();
    else img.addEventListener("error", fallback, { once: true });
  });

  /* ---------- Dialog elements ---------- */
  const panels = { date: $("[data-panel='date']"), time: $("[data-panel='time']"), details: $("[data-panel='details']"), done: $("[data-panel='done']") };
  const stepper = $(".vc-steps");
  const stepItems = [...dialog.querySelectorAll("[data-step-ind]")];
  const datesBox = $("[data-vc-dates]");
  const timesBox = $("[data-vc-times]");
  const timeHeading = $("[data-vc-time-date]");
  const toTime = $("[data-vc-to-time]");
  const toDetails = $("[data-vc-to-details]");
  const docPhoto = $("[data-vc-doc-photo]");
  const docName = $("[data-vc-doc-name]");
  const docRole = $("[data-vc-doc-role]");
  const form = $("form");
  const status = $(".vc-status");
  const submit = form.querySelector("[type='submit']");
  const summary = $("[data-vc-summary]");
  const photoInput = $("#vc-photos");
  const photoList = $("[data-vc-photo-list]");
  const photoMsg = $("[data-vc-photo-msg]");
  const phone = form.elements.phone;

  const state = { doc: null, days: [], date: null, time: null, photos: [], opener: null, step: "date" };

  /* ---------- Steps ---------- */
  const STEP_ORDER = ["date", "time", "details"];
  const showStep = (step, focus = true) => {
    state.step = step;
    Object.entries(panels).forEach(([k, p]) => { p.hidden = k !== step; });
    stepper.hidden = step === "done";
    const idx = STEP_ORDER.indexOf(step);
    stepItems.forEach((li, i) => {
      li.classList.toggle("is-done", i < idx);
      if (i === idx) li.setAttribute("aria-current", "step");
      else li.removeAttribute("aria-current");
    });
    dialog.scrollTop = 0;
    const inner = $(".vc-dialog__inner");
    if (inner) inner.scrollTop = 0;
    if (focus) {
      const h = panels[step].querySelector("[data-vc-focus]");
      if (h) h.focus({ preventScroll: true });
    }
  };

  const renderDates = () => {
    state.days = buildDays(state.doc);
    datesBox.innerHTML = "";
    state.days.forEach((d) => {
      const b = document.createElement("button");
      b.type = "button";
      b.className = "vc-date";
      b.dataset.iso = d.iso;
      const unavailable = d.closed || d.slots.length === 0;
      const note = d.closed ? "Closed" : unavailable ? "Full" : d.today ? "Today" : `${d.slots.length} slots`;
      b.innerHTML = `<span class="vc-date__wd">${WEEKDAY_SHORT[d.wd]}</span><span class="vc-date__day">${d.day}</span><span class="vc-date__mon">${MONTH_SHORT[d.month]}</span><span class="vc-date__note">${note}</span>`;
      b.setAttribute("aria-label", `${longDate(d)}${unavailable ? (d.closed ? ", closed" : ", no slots left") : `, ${d.slots.length} slots available`}`);
      b.setAttribute("aria-pressed", String(d.iso === state.date));
      if (unavailable) b.disabled = true;
      datesBox.appendChild(b);
    });
    if (state.date && !state.days.some((d) => d.iso === state.date && d.slots.length)) state.date = null;
    toTime.disabled = !state.date;
  };

  const renderTimes = () => {
    const day = state.days.find((d) => d.iso === state.date);
    timesBox.innerHTML = "";
    if (!day) return;
    timeHeading.textContent = longDate(day);
    const groups = [["Morning", (t) => t < 780], ["Afternoon", (t) => t >= 780 && t < 1020], ["Evening", (t) => t >= 1020]];
    groups.forEach(([label, test]) => {
      const list = day.slots.filter(test);
      if (!list.length) return;
      const wrap = document.createElement("div");
      wrap.className = "vc-times__group";
      const id = `vc-tg-${label.toLowerCase()}`;
      wrap.innerHTML = `<p class="vc-times__label" id="${id}">${label}</p><div class="vc-times__grid" role="group" aria-labelledby="${id}"></div>`;
      const g = wrap.lastElementChild;
      list.forEach((t) => {
        const b = document.createElement("button");
        b.type = "button";
        b.className = "vc-time";
        b.dataset.min = String(t);
        b.innerHTML = `${fmtTime(t)} <abbr title="India Standard Time">IST</abbr>`;
        b.setAttribute("aria-label", `${fmtTime(t)} IST`);
        b.setAttribute("aria-pressed", String(t === state.time));
        g.appendChild(b);
      });
      timesBox.appendChild(wrap);
    });
    toDetails.disabled = state.time == null;
  };

  const renderSummary = () => {
    const day = state.days.find((d) => d.iso === state.date);
    summary.innerHTML = `<div><dt>Doctor</dt><dd>${state.doc.name}</dd></div><div><dt>Date</dt><dd>${day ? longDate(day) : ""}</dd></div><div><dt>Time</dt><dd>${state.time != null ? `${fmtTime(state.time)} IST` : ""} <span class="vc-summary__len">(${state.doc.slots.slotMinutes} min)</span></dd></div>`;
  };

  datesBox.addEventListener("click", (e) => {
    const b = e.target.closest(".vc-date");
    if (!b || b.disabled) return;
    if (state.date !== b.dataset.iso) state.time = null;
    state.date = b.dataset.iso;
    datesBox.querySelectorAll(".vc-date").forEach((x) => x.setAttribute("aria-pressed", String(x === b)));
    toTime.disabled = false;
  });
  timesBox.addEventListener("click", (e) => {
    const b = e.target.closest(".vc-time");
    if (!b) return;
    state.time = Number(b.dataset.min);
    timesBox.querySelectorAll(".vc-time").forEach((x) => x.setAttribute("aria-pressed", String(x === b)));
    toDetails.disabled = false;
  });
  toTime.addEventListener("click", () => { if (!state.date) return; renderTimes(); showStep("time"); });
  toDetails.addEventListener("click", () => {
    if (state.time == null) return;
    if (!slotStillOpen(state.doc, state.date, state.time)) { renderDates(); renderTimes(); return; }
    renderSummary();
    showStep("details");
  });
  dialog.querySelectorAll("[data-vc-back]").forEach((b) => b.addEventListener("click", () => {
    const to = b.dataset.vcBack;
    if (to === "date") renderDates();
    if (to === "time") renderTimes();
    showStep(to);
  }));

  /* ---------- Phone: Indian 10-digit mobile ---------- */
  const normalisePhone = (v) => {
    let d = String(v).replace(/\D/g, "");
    if (d.length === 12 && d.startsWith("91")) d = d.slice(2);
    else if (d.length === 11 && d.startsWith("0")) d = d.slice(1);
    return d;
  };
  const checkPhone = () => {
    const d = normalisePhone(phone.value);
    phone.setCustomValidity(!phone.value || /^[6-9]\d{9}$/.test(d) ? "" : "Enter a valid 10-digit Indian mobile number, e.g. 98765 43210.");
  };
  phone.addEventListener("input", checkPhone);

  /* ---------- Photos (optional, up to 3 × 5 MB) ---------- */
  const renderPhotos = () => {
    photoList.innerHTML = "";
    state.photos.forEach((p, i) => {
      const li = document.createElement("li");
      li.className = "vc-thumb";
      const img = document.createElement("img");
      img.alt = "";
      img.src = p.url;
      const meta = document.createElement("span");
      meta.className = "vc-thumb__name";
      meta.textContent = p.file.name;
      const rm = document.createElement("button");
      rm.type = "button";
      rm.className = "vc-thumb__rm";
      rm.setAttribute("aria-label", `Remove photo ${p.file.name}`);
      rm.textContent = "Remove";
      rm.addEventListener("click", () => {
        URL.revokeObjectURL(p.url);
        state.photos.splice(i, 1);
        renderPhotos();
        photoMsg.textContent = `Photo removed. ${state.photos.length} of ${MAX_PHOTOS} added.`;
        photoInput.focus();
      });
      li.append(img, meta, rm);
      photoList.appendChild(li);
    });
    photoInput.disabled = state.photos.length >= MAX_PHOTOS;
    $("[data-vc-photo-count]").textContent = `${state.photos.length} of ${MAX_PHOTOS} added`;
  };
  photoInput.addEventListener("change", () => {
    const msgs = [];
    [...photoInput.files].forEach((file) => {
      if (state.photos.length >= MAX_PHOTOS) { msgs.push(`Only ${MAX_PHOTOS} photos can be added.`); return; }
      if (!/^image\//.test(file.type) && !/\.(jpe?g|png|webp|heic|heif)$/i.test(file.name)) { msgs.push(`${file.name} is not an image.`); return; }
      if (file.size > MAX_PHOTO_BYTES) { msgs.push(`${file.name} is larger than 5 MB.`); return; }
      state.photos.push({ file, url: URL.createObjectURL(file) });
    });
    photoInput.value = "";
    renderPhotos();
    photoMsg.textContent = [...new Set(msgs)].join(" ") || `${state.photos.length} of ${MAX_PHOTOS} added.`;
    photoMsg.dataset.state = msgs.length ? "error" : "";
  });

  /** Downscale large photos to keep the whole submission under Netlify's 8 MB limit. Falls back to the original. */
  const shrink = async (file) => {
    if (file.size < 900 * 1024 || typeof createImageBitmap !== "function") return file;
    try {
      const bmp = await createImageBitmap(file);
      const scale = Math.min(1, 1800 / Math.max(bmp.width, bmp.height));
      const c = document.createElement("canvas");
      c.width = Math.round(bmp.width * scale);
      c.height = Math.round(bmp.height * scale);
      c.getContext("2d").drawImage(bmp, 0, 0, c.width, c.height);
      if (bmp.close) bmp.close();
      const blob = await new Promise((res) => c.toBlob(res, "image/jpeg", 0.85));
      if (!blob || blob.size >= file.size) return file;
      return new File([blob], file.name.replace(/\.[^.]+$/, "") + ".jpg", { type: "image/jpeg" });
    } catch {
      return file;
    }
  };

  /* ---------- Submit ---------- */
  const setError = (html) => { status.dataset.state = "error"; status.innerHTML = html; };
  form.addEventListener("submit", async (e) => {
    e.preventDefault();
    status.textContent = "";
    status.removeAttribute("data-state");
    checkPhone();
    if (!form.reportValidity()) return;
    if (!slotStillOpen(state.doc, state.date, state.time)) {
      setError("Sorry, that time has just passed. Please choose another slot.");
      renderDates();
      renderTimes();
      showStep("time");
      return;
    }
    const day = state.days.find((d) => d.iso === state.date);
    form.elements.doctor.value = state.doc.name;
    form.elements.date.value = `${state.date} (${WEEKDAY_LONG[day.wd]})`;
    form.elements.time.value = `${fmtTime(state.time)} IST`;
    form.elements.timezone.value = TZ_LABEL;

    submit.disabled = true;
    submit.classList.add("is-loading");
    const label = submit.querySelector("span");
    const labelText = label.textContent;
    label.textContent = "Sending…";
    try {
      const data = new FormData(form);
      data.set("form-name", FORM_NAME);
      data.set("phone", `+91 ${normalisePhone(phone.value)}`);
      const files = await Promise.all(state.photos.map((p) => shrink(p.file)));
      const total = files.reduce((n, f) => n + f.size, 0);
      if (total > MAX_UPLOAD_BYTES) {
        setError("Your photos are too large to send together. Please remove one or use smaller images.");
        return;
      }
      files.forEach((f, i) => data.set(`photo${i + 1}`, f, f.name));
      // No Content-Type header: the browser sets the multipart boundary itself.
      const res = await fetch(FORM_ENDPOINT, { method: "POST", body: data });
      if (!res.ok) throw new Error(String(res.status));
      renderDone(day);
    } catch (err) {
      const tooBig = err && err.message === "413";
      setError(`${tooBig ? "Your photos are too large to send. Please remove one and try again." : "Sorry, your booking request could not be sent. Please check your connection and try again."} You can also <a href="${WHATSAPP_URL}" target="_blank" rel="noopener">message us on WhatsApp</a>.`);
    } finally {
      submit.disabled = false;
      submit.classList.remove("is-loading");
      label.textContent = labelText;
    }
  });

  const renderDone = (day) => {
    $("[data-vc-done-summary]").innerHTML = `<div><dt>Doctor</dt><dd>${state.doc.name}</dd></div><div><dt>Requested</dt><dd>${longDate(day)}, ${fmtTime(state.time)} IST</dd></div>`;
    form.reset();
    state.photos.forEach((p) => URL.revokeObjectURL(p.url));
    state.photos = [];
    renderPhotos();
    showStep("done");
  };

  /* ---------- Open / close, focus trap ---------- */
  const lock = (on) => {
    const lenis = window.SHI && window.SHI.lenis;
    if (lenis) on ? lenis.stop() : lenis.start();
    root.classList.toggle("is-locked", on);
  };
  const open = (doc, opener) => {
    state.doc = doc;
    state.opener = opener;
    state.date = null;
    state.time = null;
    const card = grid.querySelector(`.vc-photo[data-doctor="${doc.id}"]`);
    docPhoto.innerHTML = card ? card.innerHTML : "";
    docPhoto.className = `vc-photo vc-photo--sm${card && card.classList.contains("vc-photo--initials") ? " vc-photo--initials" : ""}`;
    docPhoto.querySelectorAll("img").forEach((i) => { i.alt = ""; i.removeAttribute("loading"); });
    docName.textContent = doc.name;
    docRole.textContent = doc.role;
    status.textContent = "";
    status.removeAttribute("data-state");
    photoMsg.textContent = "";
    renderPhotos();
    renderDates();
    dialog.showModal();
    lock(true);
    showStep("date");
  };
  const close = () => { if (dialog.open) dialog.close(); };

  grid.addEventListener("click", (e) => {
    const b = e.target.closest("[data-book]");
    if (!b) return;
    const doc = DOCTORS.find((d) => d.id === b.dataset.book);
    if (!doc) return;
    e.preventDefault();
    open(doc, b);
  });
  dialog.querySelectorAll("[data-vc-close]").forEach((b) => b.addEventListener("click", close));
  dialog.addEventListener("click", (e) => { if (e.target === dialog) close(); });
  dialog.addEventListener("close", () => { lock(false); if (state.opener) state.opener.focus(); });
  dialog.addEventListener("keydown", (e) => {
    if (e.key !== "Tab") return;
    const items = [...dialog.querySelectorAll("button, [href], input, select, textarea, [tabindex]:not([tabindex='-1'])")]
      .filter((el) => !el.disabled && el.offsetParent !== null && el.getAttribute("tabindex") !== "-1");
    if (!items.length) return;
    const first = items[0], last = items[items.length - 1];
    if (e.shiftKey && (document.activeElement === first || !dialog.contains(document.activeElement) || document.activeElement === dialog)) { e.preventDefault(); last.focus(); }
    else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
  });
})();
