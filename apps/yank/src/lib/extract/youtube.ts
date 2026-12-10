import "server-only";
import { execFile } from "node:child_process";
import { createHash, randomUUID } from "node:crypto";
import { readFileSync, renameSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { env } from "~/env";
import { ExtractError, type Media, type Post, type Variant } from "./types";

const TIMEOUT = 40_000;
const TTL = 5 * 60_000;
const MIN_HEIGHT = 360;

export interface YouTubeStream {
  format: string;
  url: string;
  headers: Record<string, string>;
  availableAt?: number;
  mime: string;
  size?: number;
  width?: number;
  height?: number;
  fps?: number;
  bitrate: number;
  hasVideo: boolean;
  hasAudio: boolean;
  hdr: boolean;
  original: boolean;
  drc: boolean;
}

export interface YouTubeVideo {
  id: string;
  title: string;
  author: string;
  handle?: string;
  durationMs?: number;
  thumbnail?: string;
  streams: YouTubeStream[];
}

interface YtDlpFormat {
  format_id: string;
  url?: string;
  protocol?: string;
  ext?: string;
  vcodec?: string;
  acodec?: string;
  width?: number;
  height?: number;
  fps?: number;
  filesize?: number;
  filesize_approx?: number;
  tbr?: number;
  dynamic_range?: string;
  format_note?: string;
  has_drm?: boolean;
  available_at?: number;
  http_headers?: Record<string, string>;
}

interface YtDlpInfo {
  title?: string;
  uploader?: string;
  channel?: string;
  uploader_id?: string;
  duration?: number;
  thumbnail?: string;
  live_status?: string;
  formats?: YtDlpFormat[];
}

const root = join(/* turbopackIgnore: true */ process.cwd(), ".yt-dlp");

function binary(): string {
  try {
    return join(
      /* turbopackIgnore: true */ root,
      readFileSync(
        /* turbopackIgnore: true */ join(root, "BIN"),
        "utf8",
      ).trim(),
    );
  } catch {
    throw new ExtractError("upstream", "yt-dlp isn't installed");
  }
}

function errorFrom(stderr: string): ExtractError {
  const line =
    stderr
      .split("\n")
      .reverse()
      .find((l) => l.startsWith("ERROR:")) ?? stderr.trim().split("\n").pop();
  const reason = (line ?? "")
    .replace(/^ERROR:\s*(\[[^\]]+\]\s*)?([\w-]{11}:\s*)?/, "")
    .trim();
  const r = reason.toLowerCase();
  if (r.includes("bot")) return new ExtractError("upstream", reason);
  if (/\b(age|inappropriate|mature)\b/.test(r))
    return new ExtractError("age_restricted", reason);
  if (r.includes("private") || r.includes("members"))
    return new ExtractError("private", reason);
  if (/\blive\b|premiere|will begin/.test(r))
    return new ExtractError("live", reason);
  if (
    (r.includes("unavailable") && !r.includes("country")) ||
    r.includes("removed") ||
    r.includes("does not exist")
  )
    return new ExtractError("not_found", reason);
  return new ExtractError("upstream", reason || "yt-dlp failed");
}

let cookieFile: { key: string; path: string } | undefined;

function cookieArgs(): string[] {
  if (!env.YT_COOKIES) return [];
  const key = createHash("sha256").update(env.YT_COOKIES).digest("hex");
  if (cookieFile?.key !== key) {
    const path = join(
      tmpdir(),
      `yt-cookies-${process.pid}-${key.slice(0, 16)}.txt`,
    );
    const temp = `${path}.${randomUUID()}`;
    writeFileSync(temp, Buffer.from(env.YT_COOKIES, "base64"), {
      mode: 0o600,
      flag: "wx",
    });
    renameSync(temp, path);
    cookieFile = { key, path };
  }
  return ["--cookies", cookieFile.path];
}

function ytDlp(id: string): Promise<YtDlpInfo> {
  const args = [
    ...cookieArgs(),
    "--dump-json",
    "--no-playlist",
    "--no-warnings",
    "--no-progress",
    "--ignore-config",
    "--js-runtimes",
    `node:${process.execPath}`,
    "--cache-dir",
    join(tmpdir(), "yt-dlp-cache"),
    "--",
    id,
  ];
  return new Promise((resolve, reject) => {
    let bin: string;
    try {
      bin = binary();
    } catch (e) {
      return reject(e);
    }
    execFile(
      /* turbopackIgnore: true */ bin,
      args,
      {
        timeout: TIMEOUT,
        maxBuffer: 64 * 1024 * 1024,
        env: { ...process.env, HOME: tmpdir() },
      },
      (error, stdout, stderr) => {
        if (error) {
          if (error.killed)
            return reject(new ExtractError("upstream", "yt-dlp timed out"));
          return reject(errorFrom(stderr));
        }
        try {
          resolve(JSON.parse(stdout) as YtDlpInfo);
        } catch {
          reject(
            new ExtractError("upstream", "yt-dlp sent something unexpected"),
          );
        }
      },
    );
  });
}

function mimeOf(f: YtDlpFormat, video: boolean): string {
  const codec = video ? f.vcodec : f.acodec;
  const ext = !f.ext || f.ext === "m4a" ? "mp4" : f.ext;
  return `${video ? "video" : "audio"}/${ext}; codecs="${codec}"`;
}

async function load(id: string): Promise<YouTubeVideo> {
  const info = await ytDlp(id);
  if (info.live_status === "is_live" || info.live_status === "is_upcoming")
    throw new ExtractError("live");

  const streams = (info.formats ?? [])
    .filter(
      (f) =>
        f.url &&
        f.protocol === "https" &&
        !f.has_drm &&
        /^[\w-]{1,24}$/.test(f.format_id),
    )
    .map((f): YouTubeStream => {
      const hasVideo = !!f.vcodec && f.vcodec !== "none";
      const hasAudio = !!f.acodec && f.acodec !== "none";
      return {
        format: f.format_id,
        url: f.url!,
        headers: f.http_headers ?? {},
        availableAt: f.available_at ? f.available_at * 1000 : undefined,
        mime: mimeOf(f, hasVideo),
        size: f.filesize ?? f.filesize_approx ?? undefined,
        width: f.width ?? undefined,
        height: f.height ?? undefined,
        fps: f.fps ?? undefined,
        bitrate: Math.round((f.tbr ?? 0) * 1000),
        hasVideo,
        hasAudio,
        hdr: !!f.dynamic_range && f.dynamic_range !== "SDR",
        original: !/dubbed|descriptive|secondary/i.test(f.format_note ?? ""),
        drc: /-drc$/.test(f.format_id) || /\bDRC\b/.test(f.format_note ?? ""),
      };
    });
  if (streams.length === 0) throw new ExtractError("no_media");

  return {
    id,
    title: info.title ?? "",
    author: info.channel ?? info.uploader ?? "YouTube",
    handle: info.uploader_id?.match(/^@([\w.-]+)$/)?.[1],
    durationMs: info.duration ? info.duration * 1000 : undefined,
    thumbnail: info.thumbnail,
    streams,
  };
}

const videos = new Map<string, { at: number; video: Promise<YouTubeVideo> }>();

export function youtubeVideo(
  id: string,
  { fresh = false } = {},
): Promise<YouTubeVideo> {
  const now = Date.now();
  const hit = videos.get(id);
  if (hit && !fresh && now - hit.at < TTL) return hit.video;
  const video = load(id);
  videos.set(id, { at: now, video });
  video.catch(() => {
    if (videos.get(id)?.video === video) videos.delete(id);
  });
  if (videos.size > 500) {
    for (const [k, v] of videos) if (now - v.at >= TTL) videos.delete(k);
    for (const k of videos.keys()) {
      if (videos.size <= 500) break;
      videos.delete(k);
    }
  }
  return video;
}

function codecRank(mime: string): number {
  if (mime.includes("avc1")) return 0;
  if (mime.includes("av01")) return 1;
  if (mime.includes("vp09") || mime.includes("vp9")) return 2;
  return 3;
}

function side(s: YouTubeStream): number {
  return Math.min(s.width ?? 0, s.height ?? 0);
}

function qualityLabel(s: YouTubeStream): string {
  const short = side(s);
  const fps = s.fps && s.fps > 30 ? String(s.fps) : "";
  if (short >= 4320) return `8K${fps}`;
  if (short >= 2160) return `4K${fps}`;
  return `${short}p${fps}`;
}

function bestAudio(streams: YouTubeStream[]): YouTubeStream | undefined {
  return streams
    .filter((s) => s.hasAudio && !s.hasVideo && s.mime.startsWith("audio/mp4"))
    .sort(
      (a, b) =>
        Number(b.original) - Number(a.original) ||
        Number(a.drc) - Number(b.drc) ||
        b.bitrate - a.bitrate,
    )[0];
}

export function youtubeVariants(video: YouTubeVideo): Variant[] {
  const audio = bestAudio(video.streams);
  const picked = new Map<string, YouTubeStream>();
  for (const s of video.streams) {
    if (!s.hasVideo || s.hasAudio || codecRank(s.mime) > 2) continue;
    if (s.hdr) continue;
    const key = qualityLabel(s);
    const current = picked.get(key);
    if (
      !current ||
      codecRank(s.mime) < codecRank(current.mime) ||
      (codecRank(s.mime) === codecRank(current.mime) &&
        s.bitrate > current.bitrate)
    )
      picked.set(key, s);
  }

  const all = [...picked.values()].sort(
    (a, b) => side(b) - side(a) || (b.fps ?? 0) - (a.fps ?? 0),
  );
  const tall = all.filter((s) => side(s) >= MIN_HEIGHT);
  const out: Variant[] = (tall.length ? tall : all).map((s) => ({
    quality: qualityLabel(s),
    width: s.width,
    height: s.height,
    bitrate: s.bitrate,
    size: s.size && audio ? s.size + (audio.size ?? 0) : s.size,
    contentType: audio ? "video/mp4" : s.mime.split(";")[0],
    url: video.id,
    stream: { format: s.format, audio: audio?.format },
  }));
  if (audio) {
    out.push({
      quality: "Audio",
      bitrate: audio.bitrate,
      size: audio.size,
      contentType: "audio/mp4",
      url: video.id,
      stream: { format: audio.format },
    });
  }
  return out;
}

function slug(name: string): string {
  return (
    name
      .normalize("NFKD")
      .replace(/[^\w]+/g, "")
      .slice(0, 30) || "youtube"
  );
}

export async function extractYouTube(
  id: string,
  { short = false } = {},
): Promise<Post> {
  const video = await youtubeVideo(id, { fresh: true });
  const variants = youtubeVariants(video);
  if (!variants.some((v) => v.contentType.startsWith("video/")))
    throw new ExtractError("no_media");

  const top = variants[0];
  const media: Media = {
    kind: "video",
    thumbnail: `https://i.ytimg.com/vi/${id}/hqdefault.jpg`,
    width: top.width,
    height: top.height,
    durationMs: video.durationMs,
    variants,
  };

  return {
    site: "youtube",
    id,
    url: short
      ? `https://www.youtube.com/shorts/${id}`
      : `https://www.youtube.com/watch?v=${id}`,
    author: { name: video.author, handle: video.handle ?? slug(video.author) },
    text: video.title.trim(),
    thumbnail: media.thumbnail,
    media: [media],
  };
}
