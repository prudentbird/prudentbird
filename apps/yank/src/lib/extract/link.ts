import type { Site } from "./types";

export type ParsedLink =
  | { ok: true; site: "x"; id: string; url: string }
  | {
      ok: true;
      site: "tiktok";
      id?: string;
      kind: "video" | "photo" | "short";
      url: string;
    }
  | { ok: true; site: "youtube"; id: string; short: boolean; url: string }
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

const YOUTUBE_HOSTS = new Set([
  "youtube.com",
  "m.youtube.com",
  "music.youtube.com",
  "youtube-nocookie.com",
  "youtu.be",
]);

const YOUTUBE_ID = /^[\w-]{11}$/;

const TIKTOK_SHORT_HOSTS = new Set(["vm.tiktok.com", "vt.tiktok.com"]);

function toUrl(input: string): URL | null {
  let value = input.trim();
  if (!value) return null;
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
  if (YOUTUBE_HOSTS.has(h)) return "youtube";
  return null;
}

export function parseLink(input: string): ParsedLink {
  const url = toUrl(input);
  if (!url) return { ok: false, reason: "invalid_link" };
  const host = hostOf(url);
  const site = siteOf(host);
  if (!site) return { ok: false, reason: "unsupported_site" };
  const parts = url.pathname.split("/").filter(Boolean);

  if (site === "x") {
    const at = parts.findIndex((p) => p === "status" || p === "statuses");
    const id = at >= 0 ? parts[at + 1] : undefined;
    if (!id || !/^\d{1,20}$/.test(id))
      return { ok: false, reason: "invalid_link" };
    return { ok: true, site, id, url: `https://x.com/i/status/${id}` };
  }

  if (site === "youtube") {
    const id =
      host === "youtu.be"
        ? parts[0]
        : parts[0] === "watch"
          ? url.searchParams.get("v")
          : /^(shorts|live|embed|v|e)$/.test(parts[0] ?? "")
            ? parts[1]
            : null;
    if (!id || !YOUTUBE_ID.test(id) || /^(videoseries|live_stream)$/.test(id))
      return { ok: false, reason: "invalid_link" };
    const short = parts[0] === "shorts";
    return {
      ok: true,
      site,
      id,
      short,
      url: short
        ? `https://www.youtube.com/shorts/${id}`
        : `https://www.youtube.com/watch?v=${id}`,
    };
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
