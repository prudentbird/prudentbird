# Yank

[yank.prudentbird.com](https://yank.prudentbird.com). Paste an X or TikTok post link and save its
videos, GIFs and photos in the quality you want.

## How it works

- `src/lib/extract/` — one extractor per site behind a shared `Post` shape.
  - **X**: `cdn.syndication.twimg.com/tweet-result` (the embed endpoint, no auth).
  - **TikTok**: the post page's server-rendered JSON. Desktop page first
    (`__UNIVERSAL_DATA_FOR_REHYDRATION__`, every encode), solving TikTok's
    SHA-256 WAF challenge when it appears; mobile page (`api-data`) as a fallback.
- `src/app/api/file` — streams allowlisted media hosts only, with
  `Content-Disposition` filenames (`handle-id-1080p.mp4`). TikTok files need the
  page's `tt_chain_token` cookie and a tiktok.com Referer, so they always go
  through it; X files go through it for downloads and load directly for previews.
- `/?url=…` is the shareable results URL. The page streams: shell first, then
  the extractor result inside `<Suspense>`.

## Commands

```sh
pnpm dev:yank                 # next dev
pnpm --filter yank test       # vitest: link parsing + normalization against fixtures
pnpm --filter yank lint
pnpm --filter yank typecheck
pnpm build --filter=yank
```

Fixtures in `tests/fixtures/` are real responses saved on 2026-12-02.

## Deploy

Vercel project with Root Directory `apps/yank` and the domain
`yank.prudentbird.com`. `NEXT_PUBLIC_SITE_URL` is optional and only needed to
override that canonical origin.
