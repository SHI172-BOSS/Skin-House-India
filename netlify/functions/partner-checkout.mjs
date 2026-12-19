/**
 * Partner onboarding checkout (POST /api/partner-checkout).
 *
 * Returns the onboarding fee plus how to pay it. Payment details live in Netlify environment variables (Project
 * configuration > Environment variables), so they can be changed without touching code. There are no discounts or
 * promo codes (NMC guidelines, Dec 2026):
 *
 *   PARTNER_FEE              Base onboarding fee in rupees (default 2500)
 *   PARTNER_UPI_ID           UPI ID that receives payments, e.g. "skinhouseindia@okaxis". Enables the UPI QR.
 *   PARTNER_UPI_NAME         Payee name shown in UPI apps (default "Skin House India")
 *   PARTNER_PAYLINK_<AMOUNT> Optional hosted payment link for the fee, e.g. PARTNER_PAYLINK_2500 (a Razorpay Payment
 *                            Page or similar). When set it is used instead of UPI.
 *
 * With nothing configured the page still takes the application and the team sends payment details on WhatsApp.
 */
const env = (k) => {
  const v = globalThis.Netlify?.env?.get(k) ?? process.env[k];
  return typeof v === "string" ? v.trim() : "";
};

const json = (body, status = 200) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json; charset=utf-8", "Cache-Control": "no-store" },
  });

export default async (req) => {
  if (req.method !== "POST") return json({ error: "Method not allowed" }, 405);
  const fee = Number.parseInt(env("PARTNER_FEE"), 10) > 0 ? Number.parseInt(env("PARTNER_FEE"), 10) : 2500;
  const amount = fee;

  const payUrl = env(`PARTNER_PAYLINK_${amount}`);
  const upiId = env("PARTNER_UPI_ID");
  let payment = { method: "manual" };
  if (/^https:\/\//.test(payUrl)) payment = { method: "link", url: payUrl };
  else if (/^[\w.\-]{2,256}@[a-zA-Z][\w.\-]{1,64}$/.test(upiId)) {
    payment = { method: "upi", upiId, payeeName: env("PARTNER_UPI_NAME") || "Skin House India" };
  }

  return json({ fee, amount, payment });
};

export const config = { path: "/api/partner-checkout" };
