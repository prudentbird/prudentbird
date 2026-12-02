import type { Site } from "./types";

export type ParsedLink =
  | { ok: true; site: "x"; id: string; url: string }
  | {
      ok: true;
      site: "tiktok";
      /** Missing for short links until they're resolved. */
      id?: string;
      kind: "video" | "photo" | "short";
      url: string;
    }
  | { ok: false; reason: "invalid_link" | "unsupported_site" };

const X_HOSTS = new Set([
  "x.com",
  "twitter.com",
  "mobile.x.com",
  "mobile.twitter.com",
  "fxtwitter.com",
  "vxtwitter.com",
  "fixupx.com",
  "fixvx.com",
]);

const TIKTOK_SHORT_HOSTS = new Set(["vm.tiktok.com", "vt.tiktok.com"]);

function toUrl(input: string): URL | null {
  let value = input.trim();
  if (!value) return null;
  // Pull the first link-looking thing out of pasted share text
  // ("Check this out! https://vm.tiktok.com/ZM…/").
  const found = value.match(/https?:\/\/\S+/i)?.[0];
  if (found) value = found;
  else if (/\s/.test(value)) return null;
  if (!/^https?:\/\//i.test(value)) value = `https://${value}`;
  try {
    const url = new URL(value);
    if (!url.hostname.includes(".")) return null;
    return url;
  } catch {
    return null;
  }
}

function hostOf(url: URL): string {
  return url.hostname.toLowerCase().replace(/^www\./, "");
}

export function siteOf(host: string): Site | null {
  const h = host.toLowerCase().replace(/^www\./, "");
  if (X_HOSTS.has(h)) return "x";
  if (h === "tiktok.com" || h.endsWith(".tiktok.com")) return "tiktok";
  return null;
}

/** Recognise an X or TikTok post link from whatever the user pasted. */
export function parseLink(input: string): ParsedLink {
  const url = toUrl(input);
  if (!url) return { ok: false, reason: "invalid_link" };
  const host = hostOf(url);
  const site = siteOf(host);
  if (!site) return { ok: false, reason: "unsupported_site" };
  const parts = url.pathname.split("/").filter(Boolean);

  if (site === "x") {
    // /user/status/123, /user/status/123/photo/1, /i/status/123,
    // /i/web/status/123, /user/statuses/123
    const at = parts.findIndex((p) => p === "status" || p === "statuses");
    const id = at >= 0 ? parts[at + 1] : undefined;
    if (!id || !/^\d{1,20}$/.test(id))
      return { ok: false, reason: "invalid_link" };
    return { ok: true, site, id, url: `https://x.com/i/status/${id}` };
  }

  if (TIKTOK_SHORT_HOSTS.has(host) || parts[0] === "t") {
    const code = TIKTOK_SHORT_HOSTS.has(host) ? parts[0] : parts[1];
    if (!code || !/^[\w-]{5,20}$/.test(code)) {
      return { ok: false, reason: "invalid_link" };
    }
    return {
      ok: true,
      site,
      kind: "short",
      url: `https://${host}/${parts.slice(0, parts[0] === "t" ? 2 : 1).join("/")}/`,
    };
  }

  // /@user/video/123, /@user/photo/123, m.tiktok.com/v/123.html,
  // /embed/v2/123, /player/v1/123
  const id =
    parts.find(
      (p, i) =>
        /^(video|photo|v|v2|v1)$/.test(parts[i - 1] ?? "") &&
        /^\d{8,25}(\.html)?$/.test(p),
    ) ?? undefined;
  const clean = id?.replace(/\.html$/, "");
  if (!clean) return { ok: false, reason: "invalid_link" };
  const kind = parts.includes("photo") ? "photo" : "video";
  const user = parts.find((p) => p.startsWith("@")) ?? "@";
  return {
    ok: true,
    site,
    id: clean,
    kind,
    url: `https://www.tiktok.com/${user}/${kind}/${clean}`,
  };
}
