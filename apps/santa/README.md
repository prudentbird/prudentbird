# Santa

`santa.prudentbird.com` — a Christmas gift swap. Pick a gift (₦2,000–₦20,000),
write a note, pay the price plus a 10% service fee through Bachs checkout. Every paid
gift is also an entry: at 00:00 WAT on 25 December a draw gives each entry a
gift from a different person, and its value can be withdrawn to a Nigerian bank
account. Values are random, so this is chance-based: sort out lottery
licensing before taking real money.

## How it works

- `src/convex/lib/gifts.ts` — the catalog (shared by the UI and Convex).
- `src/convex/lib/season.ts` — season opens 1 Nov, draws 25 Dec (WAT).
- `src/convex/lib/bachs.ts` — the [Bachs](https://docs.bachs.io) client:
  checkout sessions, banks, account lookup, payout destinations, payouts,
  webhook signatures. Amounts are naira decimal strings ("5500.00").
- `src/convex/orders.ts` — `checkout` creates a pending order and a Bachs
  checkout session (our reference rides along as its `reference`); `markPaid`
  runs from the webhook (`/bachs/webhook` in `http.ts`) and from `verify` on
  the `/thanks?checkout_id=…` return page.
- `src/convex/payouts.ts` — `wallet` (balance = received gifts minus
  withdrawals), `withdraw` (reserves the whole balance, saves the bank account
  as a Bachs payout destination and pays out to it; `payout.paid` /
  `payout.failed` webhooks settle it).
- `src/convex/christmas.ts` — `run` (the draw, from `crons.ts`), `status`,
  `stocking`. `lib/draw.ts` pairs gifts so nobody receives their own; if one
  person holds more than half the entries, Santa covers the rest himself.

## Setup

1. `cp .env.example .env.local`, then `pnpm dev:santa` from the repo root
   (runs `convex dev`, which creates the deployment and `_generated/`).
2. Convex env: `npx convex env set SITE_URL … BETTER_AUTH_SECRET …
GOOGLE_CLIENT_ID … GOOGLE_CLIENT_SECRET … BACHS_SECRET_KEY … BACHS_WEBHOOK_SECRET …`
   Optional: `TRUSTED_ORIGINS` (comma-separated origins or `*.host` patterns,
   e.g. a dev tunnel). Sign-in and the checkout return then work from those
   addresses too; add each one's `/api/auth/callback/google` to Google OAuth.
3. Google OAuth redirect: `<SITE_URL>/api/auth/callback/google`.
4. Bachs dashboard → Developer Portal: create an API key with
   `payments:write`, `payments:read`, `payouts:write` and `payouts:read`, and add a
   webhook destination `https://<deployment>.convex.site/bachs/webhook` for
   `collection.succeeded`, `checkout.completed`, `payout.paid` and
   `payout.failed`. Its signing secret is `BACHS_WEBHOOK_SECRET`.
5. A `sk_sandbox_…` key talks to the sandbox (simulated money; payouts to
   bank `998` / account `0001112224` fail on purpose). Switch to `sk_live_…`
   once the account is verified. Keep the NGN balance funded for payouts
   (Bachs charges ₦50 per payout on top). The fee (`SERVICE_FEE_RATE` in
   `lib/gifts.ts`) covers collection and payout fees and the ₦2,000 gifts
   Santa covers himself.

To test the draw early, run `christmas:run` with `{ "force": true }` from the
Convex dashboard. It only ever runs once per season.

`pnpm --filter santa test` runs the draw and season tests.
