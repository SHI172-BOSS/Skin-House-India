/**
 * Partner onboarding checkout (POST /api/partner-checkout).
 *
 * Checks a referral code and returns the amount to pay plus how to pay it. Referral codes and payment details live in
 * Netlify environment variables (Project configuration > Environment variables), so they stay out of this public
 * repository and can be changed without touching code:
 *
 *   PARTNER_FEE              Base onboarding fee in rupees (default 2500)
 *   PARTNER_CODES            Referral codes as CODE:DISCOUNT pairs, comma separated, e.g. "ABC-123:1999,XYZ-9:999"
 *   PARTNER_UPI_ID           UPI ID that receives payments, e.g. "skinhouseindia@okaxis". Enables the UPI QR.
 *   PARTNER_UPI_NAME         Payee name shown in UPI apps (default "Skin House India")
 *   PARTNER_PAYLINK_<AMOUNT> Optional hosted payment link for an exact amount, e.g. PARTNER_PAYLINK_2500,
 *                            PARTNER_PAYLINK_501 (Razorpay Payment Pages or similar). When the link for the amount due
 *                            is set it is used instead of UPI.
 *
 * With nothing configured the page still takes the application and the team sends payment details on WhatsApp.
 */
const env = (k) => {
  const v = globalThis.Netlify?.env?.get(k) ?? process.env[k];
  return typeof v === "string" ? v.trim() : "";
};

const normalise = (code) => String(code || "").trim().toUpperCase().replace(/\s+/g, "").slice(0, 40);

export const parseCodes = (raw) => {
  const codes = new Map();
  for (const pair of String(raw || "").split(",")) {
    const i = pair.lastIndexOf(":");
    if (i < 1) continue;
    const code = normalise(pair.slice(0, i));
    const discount = Number.parseInt(pair.slice(i + 1), 10);
    if (code && Number.isFinite(discount) && discount > 0) codes.set(code, discount);
  }
  return codes;
};

const json = (body, status = 200) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json; charset=utf-8", "Cache-Control": "no-store" },
  });

export default async (req) => {
  if (req.method !== "POST") return json({ error: "Method not allowed" }, 405);
  let body = {};
  try { body = await req.json(); } catch { /* empty or invalid body: treat as no code */ }

  const fee = Number.parseInt(env("PARTNER_FEE"), 10) > 0 ? Number.parseInt(env("PARTNER_FEE"), 10) : 2500;
  const code = normalise(body.code);
  let discount = 0;
  if (code) {
    discount = parseCodes(env("PARTNER_CODES")).get(code) || 0;
    if (!discount) return json({ valid: false, fee, amount: fee, discount: 0, message: "That referral code isn't valid." });
  }
  discount = Math.min(discount, fee - 1);
  const amount = fee - discount;

  const payUrl = env(`PARTNER_PAYLINK_${amount}`);
  const upiId = env("PARTNER_UPI_ID");
  let payment = { method: "manual" };
  if (/^https:\/\//.test(payUrl)) payment = { method: "link", url: payUrl };
  else if (/^[\w.\-]{2,256}@[a-zA-Z][\w.\-]{1,64}$/.test(upiId)) {
    payment = { method: "upi", upiId, payeeName: env("PARTNER_UPI_NAME") || "Skin House India" };
  }

  return json({ valid: true, code: code || null, fee, discount, amount, payment });
};

export const config = { path: "/api/partner-checkout" };
