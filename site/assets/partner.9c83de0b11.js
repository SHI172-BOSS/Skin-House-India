/* Partner With Us: two-step application (details, then payment) for the Netlify form "partner-application".
 * The referral code check and payment details come from /api/partner-checkout (netlify/functions/partner-checkout.mjs),
 * so codes and the UPI ID live in Netlify environment variables, not in this file. */
(() => {
  "use strict";
  const root = document.querySelector("[data-partner]");
  if (!root) return;

  const FORM_ENDPOINT = "/__forms.html";
  const API = "/api/partner-checkout";
  const WHATSAPP_URL = "https://wa.me/918849186404";
  const $ = (sel, el = root) => el.querySelector(sel);
  const $$ = (sel, el = root) => Array.from(el.querySelectorAll(sel));
  const inr = (n) => "₹" + Number(n).toLocaleString("en-IN");

  const form = $("[data-pp-form]");
  const steps = { details: $("[data-pp-step='details']"), pay: $("[data-pp-step='pay']") };
  const dots = { details: $("[data-pp-dot='details']"), pay: $("[data-pp-dot='pay']") };
  const codeInput = $("#pp-code");
  const applyBtn = $("[data-pp-apply]");
  const codeStatus = $("[data-pp-code-status]");
  const status = $("[data-pp-status]");
  const nextLabel = $("[data-pp-next-label]");
  const price = { was: $("[data-pp-was]"), now: $("[data-pp-price]"), offer: $("[data-pp-offer]") };
  const success = $("[data-pp-success]");

  let quote = null; // last successful response from the API for the current code
  let busy = false;

  const setStatus = (el, text, state) => {
    el.textContent = text || "";
    if (state) el.dataset.state = state; else el.removeAttribute("data-state");
  };

  const fetchQuote = async (code) => {
    const res = await fetch(API, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ code }),
    });
    if (!res.ok) throw new Error(String(res.status));
    return res.json();
  };

  const showPrice = (q) => {
    const fee = q ? q.fee : 2500;
    const amount = q ? q.amount : fee;
    const discounted = Boolean(q && q.discount > 0);
    price.now.textContent = inr(amount);
    price.was.hidden = !discounted;
    price.was.querySelector("s").lastChild.textContent = inr(fee);
    price.offer.hidden = !discounted;
    price.offer.textContent = discounted ? `Referral code applied: ${inr(q.discount)} off` : "";
    if (discounted && price.now.animate && !matchMedia("(prefers-reduced-motion: reduce)").matches) {
      price.now.animate([{ transform: "scale(1.12)", filter: "brightness(1.4)" }, { transform: "none", filter: "none" }], { duration: 600, easing: "cubic-bezier(.2,.8,.2,1)" });
    }
    nextLabel.textContent = `Continue to payment · ${inr(amount)}`;
    $$("[data-pp-pay-amount]").forEach((el) => { el.textContent = inr(amount); });
  };

  /* Checks the code in the box (empty means no code). Returns the quote, or null if the code is invalid or the check failed. */
  const applyCode = async () => {
    const code = codeInput.value.trim();
    if (quote && (quote.code || "") === code.toUpperCase().replace(/\s+/g, "")) return quote;
    applyBtn.disabled = true;
    setStatus(codeStatus, code ? "Checking code…" : "");
    try {
      const q = await fetchQuote(code);
      if (!q.valid) {
        quote = null;
        showPrice(null);
        setStatus(codeStatus, q.message || "That referral code isn't valid.", "error");
        codeInput.setAttribute("aria-invalid", "true");
        return null;
      }
      quote = q;
      codeInput.removeAttribute("aria-invalid");
      showPrice(q);
      setStatus(codeStatus, q.discount ? `Code applied. You save ${inr(q.discount)}.` : "", q.discount ? "ok" : "");
      return q;
    } catch {
      // Without a code the page still works if the check is unavailable: the team sends payment details on WhatsApp.
      if (!code) return { valid: true, code: null, fee: 2500, discount: 0, amount: 2500, payment: { method: "manual" } };
      setStatus(codeStatus, "We couldn't check the code right now. Please try again in a moment.", "error");
      return null;
    } finally {
      applyBtn.disabled = false;
    }
  };

  applyBtn.addEventListener("click", () => { quote = null; applyCode(); });
  codeInput.addEventListener("keydown", (e) => { if (e.key === "Enter") { e.preventDefault(); quote = null; applyCode(); } });
  codeInput.addEventListener("input", () => {
    if (quote && quote.code) { quote = null; showPrice(null); }
    codeInput.removeAttribute("aria-invalid");
    setStatus(codeStatus, "");
  });

  const goTo = (name) => {
    for (const [k, el] of Object.entries(steps)) el.hidden = k !== name;
    dots.details.classList.toggle("is-current", name === "details");
    dots.details.classList.toggle("is-done", name === "pay");
    dots.pay.classList.toggle("is-current", name === "pay");
    setStatus(status, "");
    const card = root.querySelector(".partner-form-card");
    if (card.getBoundingClientRect().top < 70) card.scrollIntoView({ behavior: "smooth", block: "start" });
  };

  const renderQr = (text) => {
    const box = $("[data-pp-qr]");
    box.innerHTML = "";
    if (typeof window.qrcode !== "function") { box.hidden = true; return; }
    const qr = window.qrcode(0, "M");
    qr.addData(text);
    qr.make();
    box.innerHTML = qr.createSvgTag({ cellSize: 4, margin: 3, scalable: true });
    box.hidden = false;
  };

  const preparePayment = (q) => {
    const p = q.payment || { method: "manual" };
    form.elements.amount.value = String(q.amount);
    form.elements.applied_code.value = q.code || "";
    form.elements.payment_method.value = p.method;
    $("[data-pp-pay-upi]").hidden = p.method !== "upi";
    $("[data-pp-pay-link]").hidden = p.method !== "link";
    $("[data-pp-pay-manual]").hidden = p.method !== "manual";
    const ref = $("[data-pp-ref]");
    const refLink = $("[data-pp-ref-link]");
    ref.required = p.method === "upi";
    refLink.required = p.method === "link";
    // Only the visible reference box is submitted as payment_ref.
    ref.name = p.method === "upi" ? "payment_ref" : "";
    refLink.name = p.method === "link" ? "payment_ref" : "";
    if (p.method === "upi") {
      const note = `SHI Partner ${form.elements.business.value}`.slice(0, 50);
      const params = new URLSearchParams({ pa: p.upiId, pn: p.payeeName, am: q.amount.toFixed(2), cu: "INR", tn: note });
      const uri = "upi://pay?" + params.toString().replace(/\+/g, "%20").replace(/%40/g, "@");
      $("[data-pp-upi-link]").href = uri;
      $("[data-pp-upi-id]").textContent = p.upiId;
      $("[data-pp-payee]").textContent = p.payeeName && p.payeeName !== "Skin House India" ? `Your app will show the payee as ${p.payeeName}, for Skin House India.` : "";
      renderQr(uri);
    } else if (p.method === "link") {
      $("[data-pp-pay-url]").href = p.url;
    }
    $("[data-pp-submit-label]").textContent = p.method === "manual" ? "Submit application" : "I've paid, submit application";
  };

  $("[data-pp-copy]").addEventListener("click", async (e) => {
    const btn = e.currentTarget;
    try {
      await navigator.clipboard.writeText($("[data-pp-upi-id]").textContent);
      btn.textContent = "Copied";
    } catch {
      btn.textContent = "Copy failed";
    }
    setTimeout(() => { btn.textContent = "Copy"; }, 1800);
  });

  $("[data-pp-back]").addEventListener("click", () => goTo("details"));

  const invalidIn = (el) => $$("input, select, textarea", el).find((f) => f.name && !f.disabled && !f.checkValidity());

  form.addEventListener("submit", async (e) => {
    e.preventDefault();
    if (busy) return;
    const onDetails = !steps.details.hidden;
    const bad = invalidIn(onDetails ? steps.details : steps.pay);
    if (bad) { bad.reportValidity(); bad.focus(); return; }
    busy = true;
    const btn = (onDetails ? steps.details : steps.pay).querySelector("[type='submit']");
    btn.disabled = true;
    btn.classList.add("is-loading");
    try {
      if (onDetails) {
        const q = await applyCode();
        if (!q) { if (codeInput.value.trim()) codeInput.focus(); return; }
        preparePayment(q);
        goTo("pay");
        return;
      }
      const res = await fetch(FORM_ENDPOINT, {
        method: "POST",
        headers: { "Content-Type": "application/x-www-form-urlencoded" },
        body: new URLSearchParams(new FormData(form)).toString(),
      });
      if (!res.ok) throw new Error(String(res.status));
      const method = form.elements.payment_method.value;
      $("[data-pp-success-text]").textContent = method === "manual"
        ? "Thank you! Our partnerships team will message you on WhatsApp with payment details and set up your onboarding call."
        : "Thank you! Our team will confirm your payment and message you on WhatsApp to set up your onboarding call.";
      $("[data-pp-success-actions]").innerHTML = `<a class="btn btn--ghost" href="${WHATSAPP_URL}" target="_blank" rel="noopener">Chat on WhatsApp</a>`;
      form.hidden = true;
      success.hidden = false;
      requestAnimationFrame(() => success.classList.add("is-shown"));
      $("[data-pp-success-title]").focus();
    } catch {
      setStatus(status, "", "error");
      status.innerHTML = `Sorry, something went wrong. Please try again or <a href="${WHATSAPP_URL}" target="_blank" rel="noopener">message us on WhatsApp</a>.`;
    } finally {
      busy = false;
      btn.disabled = false;
      btn.classList.remove("is-loading");
    }
  });
})();
