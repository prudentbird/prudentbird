import "server-only";
import { Innertube, Log } from "youtubei.js";
import { ExtractError, type Media, type Post, type Variant } from "./types";

Log.setLevel(Log.Level.NONE);

const TIMEOUT = 9000;
const TTL = 5 * 60_000;
const MIN_HEIGHT = 360;

export interface YouTubeStream {
  itag: number;
  url: string;
  mime: string;
  size?: number;
  width?: number;
  height?: number;
  fps?: number;
  bitrate: number;
  hasVideo: boolean;
  hasAudio: boolean;
  label?: string;
  original: boolean;
}

export interface YouTubeVideo {
  id: string;
  title: string;
  author: string;
  channelId?: string;
  durationMs?: number;
  thumbnail?: string;
  streams: YouTubeStream[];
}

let client: Promise<Innertube> | undefined;

function innertube(): Promise<Innertube> {
  client ??= Innertube.create({
    retrieve_player: false,
    generate_session_locally: true,
    fetch: (input, init) =>
      fetch(input, {
        ...init,
        signal: init?.signal ?? AbortSignal.timeout(TIMEOUT),
      }),
  }).catch((e: unknown) => {
    client = undefined;
    throw e;
  });
  return client;
}

function playabilityError(status: string, reason: string): ExtractError {
  const r = reason.toLowerCase();
  if (r.includes("bot")) return new ExtractError("upstream", reason);
  if (/\b(age|inappropriate|mature)\b/.test(r))
    return new ExtractError("age_restricted", reason);
  if (r.includes("private") || r.includes("members"))
    return new ExtractError("private", reason);
  if (status === "LIVE_STREAM_OFFLINE" || r.includes("premiere"))
    return new ExtractError("live", reason);
  if (
    status === "ERROR" ||
    (r.includes("unavailable") && !r.includes("country"))
  )
    return new ExtractError("not_found", reason);
  if (status === "LOGIN_REQUIRED") return new ExtractError("private", reason);
  return new ExtractError("upstream", reason || `YouTube status ${status}`);
}

async function load(id: string): Promise<YouTubeVideo> {
  let info: Awaited<ReturnType<Innertube["getBasicInfo"]>>;
  try {
    const yt = await innertube();
    info = await yt.getBasicInfo(id, { client: "IOS" });
  } catch (e) {
    if (e instanceof ExtractError) throw e;
    const playability = (
      e as { info?: { status?: string; reason?: string } } | undefined
    )?.info;
    if (playability?.status)
      throw playabilityError(
        playability.status,
        playability.reason ?? (e instanceof Error ? e.message : ""),
      );
    throw new ExtractError(
      "upstream",
      e instanceof Error ? e.message : "YouTube didn't respond",
    );
  }

  const status = info.playability_status?.status ?? "ERROR";
  if (status !== "OK")
    throw playabilityError(status, info.playability_status?.reason ?? "");
  const basic = info.basic_info;
  if (basic.is_live || basic.is_upcoming) throw new ExtractError("live");

  const streams = (info.streaming_data?.adaptive_formats ?? [])
    .filter((f) => f.url && !f.drm_families?.length && !f.is_type_otf)
    .map((f): YouTubeStream => ({
      itag: f.itag,
      url: f.url!,
      mime: f.mime_type,
      size: f.content_length || undefined,
      width: f.width,
      height: f.height,
      fps: f.fps,
      bitrate: f.bitrate,
      hasVideo: f.has_video,
      hasAudio: f.has_audio,
      label: f.quality_label,
      original: !f.audio_track || f.audio_track.audio_is_default,
    }));
  if (streams.length === 0) throw new ExtractError("no_media");

  return {
    id,
    title: basic.title ?? "",
    author: basic.author ?? "YouTube",
    channelId: basic.channel_id,
    durationMs: basic.duration ? basic.duration * 1000 : undefined,
    thumbnail: basic.thumbnail?.[0]?.url,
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
        Number(b.original) - Number(a.original) || b.bitrate - a.bitrate,
    )[0];
}

export function youtubeVariants(video: YouTubeVideo): Variant[] {
  const audio = bestAudio(video.streams);
  const picked = new Map<string, YouTubeStream>();
  for (const s of video.streams) {
    if (!s.hasVideo || s.hasAudio || codecRank(s.mime) > 2) continue;
    if (s.label?.includes("HDR")) continue;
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
    contentType: "video/mp4",
    url: video.id,
    stream: { itag: s.itag, audio: audio?.itag },
  }));
  if (audio) {
    out.push({
      quality: "Audio",
      bitrate: audio.bitrate,
      size: audio.size,
      contentType: "audio/mp4",
      url: video.id,
      stream: { itag: audio.itag },
    });
  }
  return out;
}

async function channelHandle(id: string): Promise<string | undefined> {
  try {
    const res = await fetch(
      `https://www.youtube.com/oembed?format=json&url=${encodeURIComponent(`https://www.youtube.com/watch?v=${id}`)}`,
      { signal: AbortSignal.timeout(3000), cache: "no-store" },
    );
    if (!res.ok) return undefined;
    const json = (await res.json()) as { author_url?: string };
    return json.author_url?.match(/\/@([\w.-]+)/)?.[1];
  } catch {
    return undefined;
  }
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
  const [video, handle] = await Promise.all([
    youtubeVideo(id, { fresh: true }),
    channelHandle(id),
  ]);
  const variants = youtubeVariants(video);
  if (!variants.some((v) => v.contentType.startsWith("video/")))
    throw new ExtractError("no_media");

  const top = variants[0];
  const media: Media = {
    kind: "video",
    thumbnail: video.thumbnail ?? `https://i.ytimg.com/vi/${id}/hqdefault.jpg`,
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
    author: { name: video.author, handle: handle ?? slug(video.author) },
    text: video.title.trim(),
    thumbnail: media.thumbnail,
    media: [media],
  };
}
