# Skin House India website

Static site for https://skinhouseindia.com, hosted on Netlify (project `skinhouseindia`).

- `site/`: the published files (HTML, CSS, JS, images). There is no build step.
- `netlify.toml`: publish folder and cache headers.
- Forms: Netlify Forms `contact-inquiry`, `video-consultation-booking` and `partner-application` (registered in `site/__forms.html` and the page markup).
- `netlify/functions/partner-checkout.mjs`: returns the onboarding fee and payment details for the Partner With Us page (`/partner`). The fee and the UPI ID are Netlify environment variables, documented at the top of that file:
  - `PARTNER_UPI_ID` (and optional `PARTNER_UPI_NAME`): turns on the UPI QR. Without it, applicants are told payment details will follow on WhatsApp.
  - `PARTNER_PAYLINK_<AMOUNT>` (`PARTNER_PAYLINK_2500`): optional hosted payment link (e.g. Razorpay Payment Page) for the fee; used instead of UPI when set.

Work on a branch and open a pull request: Netlify builds a deploy preview for every PR. Merging to `main` publishes to production.
