import { isAllowedMediaUrl, isTikTokHost, safeFilename } from "~/lib/files";
import { clientIp, rateLimit } from "~/lib/rate-limit";

export const maxDuration = 300;

const UA =
  "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36";

const PASS_HEADERS = [
  "content-type",
  "content-length",
  "content-range",
  "accept-ranges",
  "last-modified",
  "etag",
];

function fail(status: number, message: string) {
  return new Response(message, {
    status,
    headers: {
      "content-type": "text/plain; charset=utf-8",
      "cache-control": "no-store",
    },
  });
}

/**
 * Streams an allowlisted media file back with a filename. Previews use it
 * inline (TikTok's CDN won't serve browsers directly), downloads add `dl=1`.
 */
export async function GET(request: Request) {
  // Video previews issue several range requests while seeking.
  if (!rateLimit(`file:${clientIp(request.headers)}`, 240)) {
    return fail(429, "Too many requests. Try again in a minute.");
  }

  const params = new URL(request.url).searchParams;
  const target = params.get("u") ?? "";
  const token = params.get("t") ?? "";
  if (!isAllowedMediaUrl(target))
    return fail(400, "That file isn't from X or TikTok.");
  if (token && !/^[\w%.=+/-]{1,300}$/.test(token))
    return fail(400, "Bad token.");

  const name = safeFilename(params.get("n") ?? "yank");
  const range = request.headers.get("range");

  let url = target;
  let upstream: Response | undefined;
  for (let hop = 0; hop < 4; hop++) {
    const host = new URL(url).hostname;
    const tiktok = isTikTokHost(host);
    try {
      upstream = await fetch(url, {
        headers: {
          "user-agent": UA,
          accept: "*/*",
          ...(range ? { range } : {}),
          ...(tiktok ? { referer: "https://www.tiktok.com/" } : {}),
          ...(tiktok && token ? { cookie: `tt_chain_token=${token}` } : {}),
        },
        redirect: "manual",
        signal: request.signal,
        cache: "no-store",
      });
    } catch {
      return fail(502, "The source didn't respond.");
    }
    const location = upstream.headers.get("location");
    if (upstream.status >= 300 && upstream.status < 400 && location) {
      url = new URL(location, url).toString();
      // Redirects must stay on the allowlist too.
      if (!isAllowedMediaUrl(url))
        return fail(502, "The source redirected somewhere unexpected.");
      continue;
    }
    break;
  }

  if (!upstream || !upstream.body) return fail(502, "The source sent nothing.");
  if (upstream.status === 403 || upstream.status === 410) {
    return fail(
      410,
      "This link expired. Paste the post again for a fresh one.",
    );
  }
  if (!upstream.ok)
    return fail(502, `The source responded ${upstream.status}.`);

  const type = upstream.headers.get("content-type") ?? "";
  if (
    !/^(video|image|audio)\/|^application\/octet-stream|^binary\//.test(type)
  ) {
    return fail(502, "The source didn't send a media file.");
  }

  const headers = new Headers();
  for (const h of PASS_HEADERS) {
    const v = upstream.headers.get(h);
    if (v) headers.set(h, v);
  }
  if (!/^(video|image|audio)\//.test(type)) {
    headers.set(
      "content-type",
      name.endsWith(".mp4") ? "video/mp4" : "image/jpeg",
    );
  }
  const disposition = params.get("dl") === "1" ? "attachment" : "inline";
  headers.set(
    "content-disposition",
    `${disposition}; filename="${name}"; filename*=UTF-8''${encodeURIComponent(name)}`,
  );
  headers.set("cache-control", "private, max-age=3600");
  headers.set("x-content-type-options", "nosniff");
  headers.set("cross-origin-resource-policy", "same-origin");

  return new Response(upstream.body, { status: upstream.status, headers });
}
