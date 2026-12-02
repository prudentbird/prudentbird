/* Shared by the proxy route (server) and the download UI (client). */

const EXACT_HOSTS = new Set(["video.twimg.com", "pbs.twimg.com"]);

const TIKTOK_CDN_SUFFIXES = [
  ".tiktokcdn.com",
  ".tiktokcdn-us.com",
  ".tiktokcdn-eu.com",
  ".tiktokv.com",
  ".tiktokv.us",
  ".tiktokv.eu",
  ".ibyteimg.com",
  ".byteoversea.com",
  ".muscdn.com",
];

/** Media hosts we're willing to stream through. Nothing else. */
export function isAllowedMediaUrl(raw: string): boolean {
  let url: URL;
  try {
    url = new URL(raw);
  } catch {
    return false;
  }
  if (url.protocol !== "https:" || url.username || url.password || url.port)
    return false;
  const host = url.hostname.toLowerCase();
  if (EXACT_HOSTS.has(host)) return true;
  // The TikTok web player's video hosts: v16-webapp-prime.tiktok.com, …
  if (/^v\d+[\w-]*\.tiktok\.com$/.test(host)) return true;
  if (host === "www.tiktok.com" && url.pathname.startsWith("/aweme/v1/play/"))
    return true;
  return TIKTOK_CDN_SUFFIXES.some((s) => host.endsWith(s));
}

export function isTikTokHost(host: string): boolean {
  return (
    host.endsWith("tiktok.com") ||
    TIKTOK_CDN_SUFFIXES.some((s) => host.endsWith(s))
  );
}

export function safeFilename(name: string): string {
  const cleaned = name
    .normalize("NFKD")
    .replace(/[^\w.-]+/g, "-")
    .replace(/-+/g, "-")
    .replace(/^[-.]+|-+$/g, "")
    .slice(0, 120);
  return cleaned || "yank";
}

export interface FileRequest {
  url: string;
  name: string;
  token?: string;
  download?: boolean;
}

/** Same-origin URL that streams a media file through the proxy. */
export function fileHref({ url, name, token, download }: FileRequest): string {
  const params = new URLSearchParams({ u: url, n: name });
  if (token) params.set("t", token);
  if (download) params.set("dl", "1");
  return `/api/file?${params}`;
}
