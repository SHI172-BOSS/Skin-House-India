const formName = "contact-inquiry";

const normalizeLabel = (button) => button.textContent.replace(/\s+/g, " ").trim();

const scrollToNextSection = (button) => {
  const section = button.closest("section");
  const nextSection = section?.nextElementSibling;

  if (nextSection instanceof HTMLElement) {
    nextSection.scrollIntoView({ behavior: "smooth", block: "start" });
  }
};

const styles = document.createElement("style");
styles.textContent = `
  .contact-dialog {
    width: min(92vw, 620px);
    padding: 0;
    border: 1px solid rgba(94, 168, 155, 0.42);
    border-radius: 24px;
    color: #f7fbfa;
    background: rgba(4, 14, 24, 0.97);
    box-shadow: 0 28px 90px rgba(0, 0, 0, 0.72);
  }
  .contact-dialog::backdrop {
    background: rgba(1, 7, 12, 0.78);
    backdrop-filter: blur(10px);
  }
  .contact-dialog__body { padding: 34px; }
  .contact-dialog__header { display: flex; align-items: flex-start; justify-content: space-between; gap: 24px; margin-bottom: 26px; }
  .contact-dialog__eyebrow { margin: 0 0 7px; color: #78c3b5; font-size: 12px; font-weight: 800; letter-spacing: .16em; text-transform: uppercase; }
  .contact-dialog h2 { margin: 0; font-size: clamp(26px, 5vw, 36px); line-height: 1.1; }
  .contact-dialog__intro { margin: 11px 0 0; color: rgba(255,255,255,.68); line-height: 1.6; }
  .contact-dialog__close { width: 42px; height: 42px; flex: 0 0 42px; border: 1px solid rgba(255,255,255,.16); border-radius: 50%; color: #fff; background: rgba(255,255,255,.06); cursor: pointer; font-size: 24px; line-height: 1; }
  .contact-dialog__form { display: grid; gap: 18px; }
  .contact-dialog__field { display: grid; gap: 8px; color: rgba(255,255,255,.82); font-size: 14px; font-weight: 700; }
  .contact-dialog input, .contact-dialog textarea { width: 100%; box-sizing: border-box; border: 1px solid rgba(168,216,209,.24); border-radius: 13px; padding: 14px 15px; color: #fff; background: rgba(255,255,255,.055); font: inherit; outline: none; }
  .contact-dialog textarea { min-height: 140px; resize: vertical; line-height: 1.55; }
  .contact-dialog input:focus, .contact-dialog textarea:focus { border-color: #78c3b5; box-shadow: 0 0 0 3px rgba(94,168,155,.14); }
  .contact-dialog__submit { border: 0; border-radius: 13px; padding: 15px 22px; color: white; background: linear-gradient(135deg, #5ea89b, #4a8f83); box-shadow: 0 14px 34px rgba(94,168,155,.25); cursor: pointer; font-size: 16px; font-weight: 800; }
  .contact-dialog__submit:disabled { cursor: wait; opacity: .65; }
  .contact-dialog__status { min-height: 22px; margin: 0; color: rgba(255,255,255,.72); font-size: 14px; }
  .contact-dialog__status[data-state="success"] { color: #9ee6d8; }
  .contact-dialog__status[data-state="error"] { color: #f2b6b6; }
  .site-contact-footer { padding: 44px 24px 50px; border-top: 1px solid rgba(94,168,155,.2); text-align: center; color: rgba(255,255,255,.62); background: linear-gradient(180deg, rgba(3,10,18,.28), rgba(3,10,18,.86)); }
  .site-contact-footer__eyebrow { margin: 0 0 7px; color: #78c3b5; font-size: 11px; font-weight: 800; letter-spacing: .18em; text-transform: uppercase; }
  .site-contact-footer__title { margin: 0; color: #f7fbfa; font-size: clamp(22px, 4vw, 30px); font-weight: 800; }
  .site-contact-footer__links { display: flex; flex-wrap: wrap; justify-content: center; gap: 14px; margin-top: 22px; }
  .site-contact-footer a { display: inline-flex; align-items: center; justify-content: center; min-width: 220px; padding: 14px 20px; border: 1px solid rgba(158,216,206,.26); border-radius: 999px; color: #c9f4ec; background: rgba(94,168,155,.09); box-shadow: inset 0 1px 0 rgba(255,255,255,.06), 0 12px 32px rgba(0,0,0,.2); text-decoration: none; font-weight: 800; transition: transform .2s ease, border-color .2s ease, background .2s ease; }
  .site-contact-footer a:hover, .site-contact-footer a:focus-visible { transform: translateY(-2px); border-color: rgba(158,216,206,.58); background: rgba(94,168,155,.16); }
  @media (max-width: 520px) { .contact-dialog__body { padding: 26px 20px; } }

  .site-pricing { display: flex; align-items: center; justify-content: center; padding: 80px 24px; }
  .site-pricing__inner { width: 100%; max-width: 1180px; margin: 0 auto; }
  .site-pricing__head { max-width: 760px; margin: 0 auto 56px; text-align: center; }
  .site-pricing__eyebrow { display: inline-block; margin: 0 0 22px; padding: 8px 20px; border: 1.5px solid rgba(94,168,155,.4); border-radius: 999px; color: #5ea89b; background: rgba(94,168,155,.13); font-size: 14px; font-weight: 700; letter-spacing: .16em; text-transform: uppercase; }
  .site-pricing__title { margin: 0; color: #fff; font-size: clamp(34px, 5vw, 48px); font-weight: 700; line-height: 1.14; letter-spacing: -.01em; }
  .site-pricing__intro { margin: 18px 0 0; color: rgba(255,255,255,.82); font-size: clamp(16px, 2vw, 20px); line-height: 1.6; }
  .site-pricing__grid { display: grid; grid-template-columns: minmax(0, 460px); justify-content: center; gap: 24px; align-items: stretch; }
  .site-pricing__card { position: relative; display: flex; flex-direction: column; padding: 34px 30px; border: 1px solid rgba(94,168,155,.28); border-radius: 24px; background: rgba(4,14,24,.82); backdrop-filter: blur(28px) saturate(160%); -webkit-backdrop-filter: blur(28px) saturate(160%); box-shadow: 0 8px 40px rgba(0,0,0,.55), inset 0 1px 0 rgba(168,216,209,.1); transition: transform .25s ease, border-color .25s ease; }
  .site-pricing__card:hover { transform: translateY(-8px); border-color: rgba(94,168,155,.5); }
  .site-pricing__card--featured { border-color: rgba(94,168,155,.55); box-shadow: 0 0 80px rgba(94,168,155,.14), 0 20px 60px rgba(0,0,0,.55); }
  .site-pricing__badge { position: absolute; top: -13px; left: 50%; transform: translateX(-50%); padding: 6px 16px; border-radius: 999px; color: #041018; background: linear-gradient(135deg, #78c3b5, #5ea89b); box-shadow: 0 8px 22px rgba(94,168,155,.4); font-size: 11px; font-weight: 800; letter-spacing: .14em; text-transform: uppercase; white-space: nowrap; }
  .site-pricing__tier { margin: 0; font-size: 13px; font-weight: 800; letter-spacing: .18em; text-transform: uppercase; }
  .site-pricing__price { margin: 14px 0 0; color: #fff; font-size: clamp(32px, 4vw, 40px); font-weight: 700; line-height: 1.1; }
  .site-pricing__original { margin: 14px 0 0; color: rgba(255,255,255,.5); font-size: 20px; font-weight: 600; }
  .site-pricing__original + .site-pricing__price { margin-top: 4px; }
  .site-pricing__offer { display: inline-block; align-self: flex-start; margin: 12px 0 0; padding: 6px 12px; border-radius: 999px; color: #041018; background: linear-gradient(135deg, #f2c4a0, #e0a878); font-size: 13px; font-weight: 800; }
  .site-pricing__rule { height: 1px; margin: 26px 0 22px; background: rgba(94,168,155,.22); }
  .site-pricing__features { margin: 0; padding: 0; list-style: none; display: grid; gap: 13px; }
  .site-pricing__features li { display: flex; gap: 11px; color: rgba(255,255,255,.82); font-size: 15px; line-height: 1.5; }
  .site-pricing__features li::before { content: "✓"; flex: 0 0 auto; color: #78c3b5; font-weight: 800; }
  .site-pricing__cta { margin-top: auto; padding-top: 26px; }
  .site-pricing__cta button { width: 100%; border: 1px solid rgba(168,216,209,.3); border-radius: 13px; padding: 15px 20px; color: #c9f4ec; background: rgba(94,168,155,.1); cursor: pointer; font: inherit; font-size: 16px; font-weight: 700; transition: background .2s ease, border-color .2s ease; }
  .site-pricing__cta button:hover, .site-pricing__cta button:focus-visible { border-color: rgba(158,216,206,.6); background: rgba(94,168,155,.2); }
  .site-pricing__card--featured .site-pricing__cta button { border: 0; color: #fff; background: linear-gradient(135deg, #5ea89b, #4a8f83); box-shadow: 0 0 32px rgba(94,168,155,.45); }
  @media (max-width: 1024px) { .site-pricing__grid { grid-template-columns: minmax(0, 1fr); max-width: 560px; margin: 0 auto; gap: 30px; } }
`;
document.head.appendChild(styles);

const dialog = document.createElement("dialog");
dialog.className = "contact-dialog";
dialog.innerHTML = `
  <div class="contact-dialog__body">
    <div class="contact-dialog__header">
      <div>
        <p class="contact-dialog__eyebrow">Skin House India</p>
        <h2 data-form-title>Leave your contact details</h2>
        <p class="contact-dialog__intro" data-form-intro>Tell us how we can help and our team can follow up with you.</p>
      </div>
      <button class="contact-dialog__close" type="button" aria-label="Close contact form">×</button>
    </div>
    <form class="contact-dialog__form" name="${formName}" method="POST" data-netlify="true" netlify-honeypot="bot-field">
      <input type="hidden" name="form-name" value="${formName}">
      <input type="hidden" name="audience" value="">
      <input type="hidden" name="tier" value="">
      <p hidden><label>Do not fill this out: <input name="bot-field"></label></p>
      <label class="contact-dialog__field">Name<input name="name" type="text" autocomplete="name" required></label>
      <label class="contact-dialog__field">Email<input name="email" type="email" autocomplete="email" required></label>
      <label class="contact-dialog__field">WhatsApp / contact number<input name="phone" type="tel" autocomplete="tel" inputmode="tel" required></label>
      <label class="contact-dialog__field">Your inquiry<textarea name="inquiry" required placeholder="Share a short paragraph about what you need help with."></textarea></label>
      <button class="contact-dialog__submit" type="submit">Send Inquiry</button>
      <p class="contact-dialog__status" role="status" aria-live="polite"></p>
    </form>
  </div>
`;
document.body.appendChild(dialog);

const contactFooterMarkup = `
  <p class="site-contact-footer__eyebrow">Private enquiries</p>
  <p class="site-contact-footer__title">Connect with Skin House India</p>
  <div class="site-contact-footer__links">
    <a href="https://wa.me/918849186404" target="_blank" rel="noopener noreferrer">WhatsApp&nbsp; · &nbsp;+91 88491 86404</a>
    <a href="mailto:info@skinhouseindia.com">Email&nbsp; · &nbsp;info@skinhouseindia.com</a>
  </div>
`;

const hexSectionLabels = ["Our Mission", "Specialisations", "Why Skin House India"];
let hexSections = [];

const collectHexSections = () => {
  hexSections = [...document.querySelectorAll("section")].filter((section) =>
    hexSectionLabels.some((label) =>
      [...section.querySelectorAll("span")].some((span) => normalizeLabel(span) === label),
    ),
  );
};

const updateHexBackground = () => {
  const viewportFocus = window.innerHeight * 0.5;
  window.__hexBackgroundOverride = hexSections.some((section) => {
    const rect = section.getBoundingClientRect();
    return rect.top <= viewportFocus && rect.bottom >= viewportFocus;
  });
};

const initializeHexSections = () => {
  collectHexSections();
  updateHexBackground();
  return hexSections.length > 0;
};

window.addEventListener("scroll", updateHexBackground, { passive: true });
window.addEventListener("resize", updateHexBackground, { passive: true });

const sectionObserver = new MutationObserver(initializeHexSections);
sectionObserver.observe(document.getElementById("root"), { childList: true, subtree: true });
initializeHexSections();

const addContactFooter = () => {
  if (document.querySelector(".site-contact-footer")) return true;

  const rootContent = document.querySelector("#root > *");
  if (!rootContent) return false;

  const footer = document.createElement("footer");
  footer.className = "site-contact-footer";
  footer.innerHTML = contactFooterMarkup;
  rootContent.appendChild(footer);
  return true;
};

const footerObserver = new MutationObserver(addContactFooter);
footerObserver.observe(document.getElementById("root"), { childList: true, subtree: true });
addContactFooter();

const pricingTiers = [
  {
    tier: "Signature",
    accent: "#f2c4a0",
    originalPrice: "₹5,00,000",
    price: "₹2,50,000",
    offer: "50% off for the first 2 dermatologists who onboard",
    features: [
      "Top / featured placement",
      "Full content calendar: SEO + social + PR",
      "First-priority lead routing",
      "Signature branded profile + video",
      "Dedicated account manager",
    ],
  },
];

const pricingCardMarkup = (tier) => `
  <article class="site-pricing__card${tier.featured ? " site-pricing__card--featured" : ""}">
    ${tier.badge ? `<span class="site-pricing__badge">${tier.badge}</span>` : ""}
    <p class="site-pricing__tier" style="color: ${tier.accent}">${tier.tier}</p>
    ${tier.originalPrice ? `<p class="site-pricing__original"><s>${tier.originalPrice}</s></p>` : ""}
    <p class="site-pricing__price">${tier.price}</p>
    ${tier.offer ? `<p class="site-pricing__offer">${tier.offer}</p>` : ""}
    <div class="site-pricing__rule"></div>
    <ul class="site-pricing__features">
      ${tier.features.map((feature) => `<li>${feature}</li>`).join("")}
    </ul>
    <div class="site-pricing__cta">
      <button type="button" data-pricing-tier="${tier.tier}" data-pricing-price="${tier.price}${tier.offer ? ` (${tier.offer}, regular ${tier.originalPrice})` : ""}">
        Choose ${tier.tier}
      </button>
    </div>
  </article>
`;

const pricingMarkup = `
  <div class="site-pricing__inner">
    <div class="site-pricing__head">
      <p class="site-pricing__eyebrow">Partnership Plan</p>
      <h2 class="site-pricing__title">The Signature partnership</h2>
      <p class="site-pricing__intro">An annual partnership fee, plus commission only on the patients we send you. It includes a 15–20% patient discount to drive first-visit bookings.</p>
    </div>
    <div class="site-pricing__grid">
      ${pricingTiers.map(pricingCardMarkup).join("")}
    </div>
  </div>
`;

const findPricingAnchor = () =>
  [...document.querySelectorAll("#root section")].find((section) =>
    [...section.querySelectorAll("h2")].some((heading) => normalizeLabel(heading) === "Join in 3 Simple Steps"),
  );

const addPricingSection = () => {
  const existing = document.querySelector(".site-pricing");
  const anchor = findPricingAnchor();

  if (!anchor) {
    existing?.remove();
    return false;
  }

  if (existing) {
    if (existing.previousElementSibling !== anchor) anchor.after(existing);
    return true;
  }

  const section = document.createElement("section");
  section.className = "site-pricing";
  section.id = "pricing";
  section.innerHTML = pricingMarkup;
  anchor.after(section);
  return true;
};

const pricingObserver = new MutationObserver(addPricingSection);
pricingObserver.observe(document.getElementById("root"), { childList: true, subtree: true });
addPricingSection();

const form = dialog.querySelector("form");
const title = dialog.querySelector("[data-form-title]");
const intro = dialog.querySelector("[data-form-intro]");
const audience = dialog.querySelector('[name="audience"]');
const tierField = dialog.querySelector('[name="tier"]');
const submitButton = dialog.querySelector('[type="submit"]');
const status = dialog.querySelector("[role='status']");

const openContactForm = (type, tier) => {
  const isDermatologist = type === "dermatologist";
  title.textContent = tier
    ? `Start with the ${tier.name} tier`
    : isDermatologist
      ? "Onboard your practice"
      : "Find a dermatologist";
  intro.textContent = tier
    ? `${tier.price}. Leave your details and we'll set up your onboarding call.`
    : isDermatologist
      ? "Leave your details and tell us about your practice or onboarding questions."
      : "Leave your details and briefly describe the skin-care support you are looking for.";
  audience.value = type;
  tierField.value = tier ? tier.name : "";
  form.elements.inquiry.value = tier ? `I'm interested in the ${tier.name} partnership tier (${tier.price}).` : "";
  status.textContent = "";
  status.removeAttribute("data-state");
  dialog.showModal();
  form.elements.name.focus();
};

dialog.querySelector(".contact-dialog__close").addEventListener("click", () => dialog.close());
dialog.addEventListener("click", (event) => {
  if (event.target === dialog) dialog.close();
});

form.addEventListener("submit", async (event) => {
  event.preventDefault();
  submitButton.disabled = true;
  submitButton.textContent = "Sending…";
  status.textContent = "Submitting your details…";
  status.removeAttribute("data-state");

  try {
    const response = await fetch("/__forms.html", {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams(new FormData(form)).toString(),
    });

    if (!response.ok) throw new Error("Submission failed");

    form.reset();
    status.textContent = "Thank you. Your inquiry has been received.";
    status.dataset.state = "success";
    window.setTimeout(() => dialog.close(), 1800);
  } catch {
    status.textContent = "Your inquiry could not be sent. Please try again.";
    status.dataset.state = "error";
  } finally {
    submitButton.disabled = false;
    submitButton.textContent = "Send Inquiry";
  }
});

document.addEventListener("click", (event) => {
  const button = event.target.closest("button");
  if (!button || dialog.contains(button)) return;

  if (button.dataset.pricingTier) {
    openContactForm("dermatologist", { name: button.dataset.pricingTier, price: button.dataset.pricingPrice });
    return;
  }

  const label = normalizeLabel(button);

  if (label.startsWith("Join as a Dermatologist")) {
    window.location.assign("/dermatologist");
    return;
  }

  if (label.startsWith("Looking for Skin Care")) {
    window.location.assign("/patient");
    return;
  }

  if (label.startsWith("Watch Demo") || label.startsWith("Learn How It Works")) {
    scrollToNextSection(button);
    return;
  }

  if (label.startsWith("Onboard Your Practice")) {
    openContactForm("dermatologist");
    return;
  }

  if (label.startsWith("Find a Dermatologist")) {
    openContactForm("patient");
  }
});
