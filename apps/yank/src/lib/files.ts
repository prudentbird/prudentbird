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

export function fileHref({ url, name, token, download }: FileRequest): string {
  const params = new URLSearchParams({ u: url, n: name });
  if (token) params.set("t", token);
  if (download) params.set("dl", "1");
  return `/api/file?${params}`;
}

export function youtubeHref({
  id,
  itag,
  name,
  download,
}: {
  id: string;
  itag: number;
  name: string;
  download?: boolean;
}): string {
  const params = new URLSearchParams({ v: id, i: String(itag), n: name });
  if (download) params.set("dl", "1");
  return `/api/yt?${params}`;
}
