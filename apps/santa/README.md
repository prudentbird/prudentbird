# Santa

`santa.prudentbird.com` — a Christmas gift exchange. Pick a virtual gift
(₦2,000–₦20,000), write a note, pay with Paystack. Every paid gift is also an
entry: at 00:00 WAT on 25 December a draw gives each entry a gift from a
different person. Gifts are keepsakes with no cash value.

## How it works

- `src/convex/lib/gifts.ts` — the catalog (shared by the UI and Convex).
- `src/convex/lib/season.ts` — season opens 1 Nov, draws 25 Dec (WAT).
- `src/convex/orders.ts` — `checkout` creates a pending order and a Paystack
  transaction; `markPaid` runs from the webhook (`/paystack/webhook` in
  `http.ts`) and from `verify` on the `/thanks` return page.
- `src/convex/christmas.ts` — `run` (the draw, from `crons.ts`), `status`,
  `stocking`. `lib/draw.ts` pairs gifts so nobody receives their own; if one
  person holds more than half the entries, Santa covers the rest himself.

## Setup

1. `cp .env.example .env.local`, then `pnpm dev:santa` from the repo root
   (runs `convex dev`, which creates the deployment and `_generated/`).
2. Convex env: `npx convex env set SITE_URL … BETTER_AUTH_SECRET …
GOOGLE_CLIENT_ID … GOOGLE_CLIENT_SECRET … PAYSTACK_SECRET_KEY …`
3. Google OAuth redirect: `<SITE_URL>/api/auth/callback/google`.
4. Paystack dashboard → Settings → API Keys & Webhooks: webhook URL
   `https://<deployment>.convex.site/paystack/webhook`. The callback URL is set
   per transaction (`<SITE_URL>/thanks`).

To test the draw early, run `christmas:run` with `{ "force": true }` from the
Convex dashboard. It only ever runs once per season.

`pnpm --filter santa test` runs the draw and season tests.
