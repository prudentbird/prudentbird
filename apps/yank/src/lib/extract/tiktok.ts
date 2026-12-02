import { createHash } from "node:crypto";
import {
  ExtractError,
  type Extractor,
  type Media,
  type Post,
  type Variant,
} from "./types";

/*
 * TikTok has no public API for this. We read the post page the web app
 * server-renders:
 *
 *   1. Desktop page → `__UNIVERSAL_DATA_FOR_REHYDRATION__` →
 *      `webapp.video-detail.itemInfo.itemStruct`. It lists every encode in
 *      `video.bitrateInfo`. TikTok sometimes answers with a WAF page instead:
 *      a SHA-256 proof of work we solve and send back as a cookie.
 *   2. Mobile page → `<script id="api-data">` → `videoDetail`. One encode
 *      only, but a different code path, so it's the fallback.
 *
 * Play URLs are the web player's (no watermark). The CDN only serves them
 * with the `tt_chain_token` cookie from the page response and a tiktok.com
 * Referer, so downloads go through our proxy with that token.
 */

const DESKTOP_UA =
  "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36";
const MOBILE_UA =
  "Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Mobile/15E148 Safari/604.1";
const TIMEOUT = 9000;

type Jar = Map<string, string>;

function absorb(jar: Jar, res: Response) {
  for (const line of res.headers.getSetCookie()) {
    const [pair] = line.split(";");
    const eq = pair.indexOf("=");
    if (eq > 0) jar.set(pair.slice(0, eq).trim(), pair.slice(eq + 1).trim());
  }
}

function cookieHeader(jar: Jar): string {
  return [...jar].map(([k, v]) => `${k}=${v}`).join("; ");
}

async function get(url: string, ua: string, jar: Jar): Promise<Response> {
  try {
    const res = await fetch(url, {
      headers: {
        "user-agent": ua,
        accept: "text/html,application/xhtml+xml",
        "accept-language": "en-US,en;q=0.9",
        ...(jar.size ? { cookie: cookieHeader(jar) } : {}),
      },
      redirect: "manual",
      signal: AbortSignal.timeout(TIMEOUT),
      cache: "no-store",
    });
    absorb(jar, res);
    return res;
  } catch {
    throw new ExtractError("upstream", "TikTok didn't respond");
  }
}

/** vm./vt. and /t/ links redirect to the full post URL. */
export async function resolveShortLink(
  url: string,
): Promise<{ id: string; url: string }> {
  let current = url;
  const jar: Jar = new Map();
  for (let hop = 0; hop < 5; hop++) {
    const res = await get(current, MOBILE_UA, jar);
    const location = res.headers.get("location");
    if (res.status < 300 || res.status >= 400 || !location) break;
    current = new URL(location, current).toString();
    const m = current.match(/\/(video|photo)\/(\d{8,25})/);
    if (m) {
      const path = new URL(current).pathname;
      return { id: m[2], url: `https://www.tiktok.com${path}` };
    }
  }
  // Dead short links bounce to the homepage.
  throw new ExtractError("not_found");
}

/** Solve the WAF proof of work: find n where sha256(a + n) == c. */
export function solveChallenge(html: string): string | null {
  const cs = html.match(/id="cs"\s+class="([^"]+)"/)?.[1];
  if (!cs) return null;
  try {
    const data = JSON.parse(Buffer.from(cs, "base64").toString("utf8")) as {
      v: { a: string; c: string };
      d?: string;
    };
    const prefix = Buffer.from(data.v.a, "base64");
    const target = Buffer.from(data.v.c, "base64").toString("hex");
    for (let n = 0; n <= 1_000_000; n++) {
      const digest = createHash("sha256")
        .update(prefix)
        .update(String(n))
        .digest("hex");
      if (digest === target) {
        data.d = Buffer.from(String(n)).toString("base64");
        return Buffer.from(JSON.stringify(data)).toString("base64");
      }
    }
  } catch {}
  return null;
}

function script(html: string, id: string): unknown {
  const re = new RegExp(`<script[^>]*id="${id}"[^>]*>([\\s\\S]*?)</script>`);
  const raw = html.match(re)?.[1];
  if (!raw) return undefined;
  try {
    return JSON.parse(raw);
  } catch {
    return undefined;
  }
}

interface Detail {
  statusCode?: number;
  statusMsg?: string;
  statusMessage?: string;
  itemInfo?: { itemStruct?: ItemStruct };
}

/** Pull the post detail out of either page flavour. */
export function detailFromHtml(html: string): Detail | undefined {
  const universal = script(html, "__UNIVERSAL_DATA_FOR_REHYDRATION__") as
    { __DEFAULT_SCOPE__?: Record<string, unknown> } | undefined;
  const fromUniversal = universal?.__DEFAULT_SCOPE__?.[
    "webapp.video-detail"
  ] as Detail | undefined;
  if (fromUniversal) return fromUniversal;
  const api = script(html, "api-data") as { videoDetail?: Detail } | undefined;
  return api?.videoDetail;
}

interface PlayAddr {
  Width?: number;
  Height?: number;
  DataSize?: number | string;
  UrlList?: string[];
}

interface ItemStruct {
  id: string;
  desc?: string;
  author?: {
    uniqueId?: string;
    nickname?: string;
    avatarMedium?: string;
    avatarThumb?: string;
  };
  video?: {
    width?: number;
    height?: number;
    duration?: number;
    cover?: string;
    originCover?: string;
    playAddr?: string;
    size?: number | string;
    bitrate?: number;
    codecType?: string;
    definition?: string;
    bitrateInfo?: {
      GearName?: string;
      Bitrate?: number;
      CodecType?: string;
      PlayAddr?: PlayAddr;
    }[];
  };
  imagePost?: {
    images?: {
      imageURL?: { urlList?: string[] };
      imageWidth?: number;
      imageHeight?: number;
    }[];
  };
}

function statusError(code: number, msg = ""): ExtractError {
  // Codes seen from the web app: 10204 missing, 10222 private,
  // 10216/10217 removed or under review.
  if (code === 10204) return new ExtractError("not_found", msg);
  if (code === 10222) return new ExtractError("private", msg);
  if (code === 10216 || code === 10217)
    return new ExtractError("not_found", msg);
  if (code === 10101 || code === 10102)
    return new ExtractError("age_restricted", msg);
  return new ExtractError("upstream", msg || `TikTok status ${code}`);
}

function hevc(codec?: string): boolean {
  return !!codec && /265|hevc|bytevc1/i.test(codec);
}

function videoVariants(v: NonNullable<ItemStruct["video"]>): Variant[] {
  const seen = new Set<string>();
  const out: Variant[] = [];
  for (const b of v.bitrateInfo ?? []) {
    const url = b.PlayAddr?.UrlList?.[0];
    if (!url) continue;
    const width = b.PlayAddr?.Width;
    const height = b.PlayAddr?.Height;
    const isHevc = hevc(b.CodecType);
    // TikTok names encodes by tier ("normal_540_0" for 576×1024).
    const tier = b.GearName?.match(/_(\d{3,4})_/)?.[1];
    const res = tier
      ? `${tier}p`
      : width && height
        ? `${Math.min(width, height)}p`
        : "MP4";
    const quality = isHevc ? `${res} HEVC` : res;
    const size = Number(b.PlayAddr?.DataSize) || undefined;
    const key = `${quality}`;
    if (seen.has(key)) continue; // keep the highest bitrate per label
    seen.add(key);
    out.push({
      quality,
      width,
      height,
      bitrate: b.Bitrate,
      size,
      contentType: "video/mp4",
      url,
    });
  }
  if (out.length === 0 && v.playAddr) {
    out.push({
      quality:
        v.definition ||
        (v.width && v.height ? `${Math.min(v.width, v.height)}p` : "MP4"),
      width: v.width,
      height: v.height,
      bitrate: v.bitrate,
      size: Number(v.size) || undefined,
      contentType: "video/mp4",
      url: v.playAddr,
    });
  }
  // H.264 first (plays everywhere), then by resolution and bitrate.
  return out.sort(
    (a, b) =>
      Number(a.quality.includes("HEVC")) - Number(b.quality.includes("HEVC")) ||
      (b.height ?? 0) - (a.height ?? 0) ||
      (b.bitrate ?? 0) - (a.bitrate ?? 0),
  );
}

export function normalizeTikTok(
  detail: Detail | undefined,
  token?: string,
): Post {
  if (!detail) throw new ExtractError("upstream", "TikTok changed its page");
  if (detail.statusCode && detail.statusCode !== 0) {
    throw statusError(
      detail.statusCode,
      detail.statusMsg || detail.statusMessage,
    );
  }
  const item = detail.itemInfo?.itemStruct;
  if (!item?.id) throw new ExtractError("not_found");

  const handle = item.author?.uniqueId ?? "tiktok";
  const media: Media[] = [];
  const images = item.imagePost?.images ?? [];

  if (images.length > 0) {
    for (const img of images) {
      const url = img.imageURL?.urlList?.[0];
      if (!url) continue;
      media.push({
        kind: "photo",
        thumbnail: url,
        width: img.imageWidth,
        height: img.imageHeight,
        variants: [
          {
            quality: "Original",
            width: img.imageWidth,
            height: img.imageHeight,
            contentType: "image/jpeg",
            url,
          },
        ],
      });
    }
  } else if (item.video) {
    const variants = videoVariants(item.video);
    if (variants.length > 0) {
      media.push({
        kind: "video",
        thumbnail: item.video.originCover || item.video.cover || "",
        width: item.video.width,
        height: item.video.height,
        durationMs: item.video.duration
          ? item.video.duration * 1000
          : undefined,
        variants,
      });
    }
  }

  if (media.length === 0) throw new ExtractError("no_media");

  return {
    site: "tiktok",
    id: item.id,
    url: `https://www.tiktok.com/@${handle}/${images.length ? "photo" : "video"}/${item.id}`,
    author: {
      name: item.author?.nickname || handle,
      handle,
      avatar: item.author?.avatarMedium || item.author?.avatarThumb,
    },
    text: (item.desc ?? "").trim(),
    thumbnail: media[0]?.thumbnail,
    media,
    token,
  };
}

async function fromDesktop(id: string): Promise<Post | ExtractError> {
  const jar: Jar = new Map();
  // The desktop page only hydrates photo posts under /video/.
  const url = `https://www.tiktok.com/@/video/${id}`;
  let res = await get(url, DESKTOP_UA, jar);
  let html = await res.text();
  if (html.includes("_wafchallengeid")) {
    const answer = solveChallenge(html);
    if (!answer)
      return new ExtractError("upstream", "TikTok challenge unsolved");
    jar.set("_wafchallengeid", answer);
    res = await get(url, DESKTOP_UA, jar);
    html = await res.text();
  }
  if (res.status === 429) return new ExtractError("rate_limited");
  try {
    return normalizeTikTok(detailFromHtml(html), jar.get("tt_chain_token"));
  } catch (e) {
    if (e instanceof ExtractError) return e;
    throw e;
  }
}

async function fromMobile(id: string): Promise<Post> {
  const jar: Jar = new Map();
  const res = await get(`https://www.tiktok.com/@/video/${id}`, MOBILE_UA, jar);
  if (res.status === 429) throw new ExtractError("rate_limited");
  const html = await res.text();
  return normalizeTikTok(detailFromHtml(html), jar.get("tt_chain_token"));
}

export const tiktok: Extractor = {
  site: "tiktok",
  async extract(id) {
    const desktop = await fromDesktop(id);
    if (!(desktop instanceof ExtractError)) return desktop;
    // Definitive answers (missing, private, no media) don't need a retry.
    if (desktop.code !== "upstream" && desktop.code !== "rate_limited")
      throw desktop;
    try {
      return await fromMobile(id);
    } catch (e) {
      if (e instanceof ExtractError && e.code === "upstream") throw desktop;
      throw e;
    }
  },
};
