# Santa

`santa.prudentbird.com` — a free Christmas gift swap. Pick an illustrated gift,
write a note and send it, up to three per person. At 00:00 WAT on 25 December a
draw gives each sender a gift and note from someone else. Gifts have no cash
value; the paid version is kept on the `feat/santa` branch.

## How it works

- `src/convex/lib/gifts.ts` — the catalog and the per-person limit.
- `src/convex/lib/season.ts` — season opens 1 Nov, draws 25 Dec (WAT).
- `src/convex/lib/note.ts` — refuses contact details, links and slurs in notes.
- `src/convex/presents.ts` — `send`, `editNote` (until the draw), `open` and `report`.
- `src/convex/christmas.ts` — `run` (the draw, from `crons.ts`), `status`,
  `stocking`. `lib/draw.ts` pairs gifts so nobody receives their own; if one
  person holds more than half the entries, Santa covers the rest himself.

- `src/lib/sound.ts` — each gift has one scene in `public/sounds`, looped
  wherever that gift is out and faded when it's put away. A new gift needs a
  `<gift id>.mp3` there and its loop points in `src/lib/sound-loops.ts`.

Reporting hides the note from the person who received it and sets `reportedAt`
on their row in the `presents` table. Nothing alerts you: filter for it in the
Convex dashboard, then follow `receivedFrom` to the note.

Feedback from the footer form lands in the `feedback` table with the sender's
email. Nothing alerts you to new messages either.

## Setup

1. `cp .env.example .env.local`, then `pnpm dev:santa` from the repo root
   (runs `convex dev`, which creates the deployment and `_generated/`).
2. Set the Convex variables listed in `.env.example` with
   `npx convex env set NAME value`, one at a time.
3. Google OAuth redirect: `<SITE_URL>/api/auth/callback/google`.

To test the draw early, run `christmas:run` with `{ "force": true }` from the
dev deployment's dashboard. It runs once per season and closes sending, so
never do this in production.

`pnpm --filter santa test` runs the draw, season and note tests.

## Deploy (Vercel)

- Root directory: `apps/santa`
- Build command: `npx convex deploy --cmd 'pnpm build'`
- Env: `CONVEX_DEPLOY_KEY` (production deploy key), `SITE_URL`,
  `NEXT_PUBLIC_SITE_URL`, `NEXT_PUBLIC_CONVEX_URL`, `NEXT_PUBLIC_CONVEX_SITE_URL`
- Set the Convex variables on production with `npx convex env set --prod …`,
  using `https://santa.prudentbird.com` as `SITE_URL`.
- Publish the Google OAuth consent screen, or only test users can sign in.
