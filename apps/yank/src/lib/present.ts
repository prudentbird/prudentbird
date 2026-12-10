import { fileHref, safeFilename, youtubeHref } from "./files";
import type { Media, Post, Variant } from "./extract/types";

export interface VariantView {
  quality: string;
  size?: number;
  name: string;
  href: string;
  copy?: string;
  copyIsProxy: boolean;
  audio?: { href: string };
  soundOnly?: boolean;
}

export interface MediaView {
  kind: Media["kind"];
  label: string;
  width?: number;
  height?: number;
  preview: string;
  poster?: string;
  embed?: string;
  durationMs?: number;
  selected: number;
  variants: VariantView[];
}

export interface PostView {
  site: Post["site"];
  url: string;
  author: Post["author"] & { avatarSrc?: string };
  text: string;
  media: MediaView[];
  zipName: string;
  photos: { name: string; href: string }[];
}

function ext(v: Variant): string {
  if (v.contentType === "image/png") return "png";
  if (v.contentType.startsWith("audio/")) return "m4a";
  if (v.contentType.startsWith("image/")) return "jpg";
  if (v.contentType === "video/webm") return "webm";
  return "mp4";
}

function qualitySlug(m: Media, v: Variant): string {
  if (m.kind === "gif") return "gif";
  if (m.kind === "photo")
    return v.quality === "Original" ? "" : v.quality.toLowerCase();
  return v.quality.toLowerCase().replace(/\s+/g, "-");
}

export function fileName(post: Post, index: number, v: Variant): string {
  const m = post.media[index];
  const parts = [post.author.handle, post.id];
  if (post.media.length > 1) parts.push(String(index + 1));
  const q = qualitySlug(m, v);
  if (q) parts.push(q);
  return safeFilename(`${parts.join("-")}.${ext(v)}`);
}

function previewVariant(m: Media): Variant {
  const playable = m.variants.filter((v) => !/HEVC/.test(v.quality));
  const pool = playable.length ? playable : m.variants;
  return [...pool].sort(
    (a, b) =>
      Math.abs((a.height ?? 720) - 720) - Math.abs((b.height ?? 720) - 720),
  )[0];
}

function labelFor(m: Media, i: number, total: number): string {
  const kind =
    m.kind === "photo" ? "Photo" : m.kind === "gif" ? "GIF" : "Video";
  return total > 1 ? `${kind} ${i + 1} of ${total}` : kind;
}

function presentYouTube(post: Post, m: Media): MediaView {
  const variants = m.variants.map((v) => {
    const name = fileName(post, 0, v);
    const format = v.stream?.format ?? "";
    const href = youtubeHref({ id: post.id, format, name, download: true });
    const audio = v.stream?.audio;
    return {
      quality: v.quality,
      size: v.size,
      name,
      href,
      copy: audio ? undefined : href,
      copyIsProxy: true,
      audio: audio
        ? {
            href: youtubeHref({
              id: post.id,
              format: audio,
              name: `${name}.m4a`,
              download: true,
            }),
          }
        : undefined,
    };
  });
  const selected = m.variants.findIndex(
    (v) =>
      v.contentType.startsWith("video/") &&
      Math.min(v.width ?? 0, v.height ?? 0) <= 1080,
  );
  return {
    kind: m.kind,
    label: "Video",
    width: m.width,
    height: m.height,
    preview: m.thumbnail,
    embed: `https://www.youtube-nocookie.com/embed/${post.id}?rel=0&playsinline=1`,
    durationMs: m.durationMs,
    selected: Math.max(0, selected),
    variants,
  };
}

export function present(post: Post): PostView {
  const proxied = post.site === "tiktok";
  const inline = (url: string, name: string) =>
    proxied ? fileHref({ url, name, token: post.token }) : url;

  const media = post.media.map((m, i): MediaView => {
    if (post.site === "youtube") return presentYouTube(post, m);
    const variants = m.variants.map((v): VariantView => {
      const name = fileName(post, i, v);
      const href = fileHref({
        url: v.url,
        name,
        token: post.token,
        download: true,
      });
      return {
        quality: v.quality,
        size: v.size,
        name,
        href,
        copy: proxied ? href : v.url,
        copyIsProxy: proxied,
      };
    });
    const source = m.variants.find((v) => !/HEVC/.test(v.quality));
    if (m.kind === "video" && source) {
      const name = fileName(post, i, {
        quality: "Audio",
        contentType: "audio/mp4",
        url: source.url,
      });
      variants.push({
        quality: "Audio",
        name,
        href: fileHref({
          url: source.url,
          name: name.replace(/\.m4a$/, ".mp4"),
          token: post.token,
          download: true,
        }),
        copyIsProxy: proxied,
        soundOnly: true,
      });
    }
    const pv = previewVariant(m);
    return {
      kind: m.kind,
      label: labelFor(m, i, post.media.length),
      width: m.width ?? pv.width,
      height: m.height ?? pv.height,
      preview:
        m.kind === "photo"
          ? inline(m.thumbnail, "preview.jpg")
          : inline(pv.url, "preview.mp4"),
      poster:
        m.kind === "photo" || !m.thumbnail
          ? undefined
          : inline(m.thumbnail, "poster.jpg"),
      selected: 0,
      variants,
    };
  });

  const photos = media
    .filter((m) => m.kind === "photo")
    .map((m) => ({ name: m.variants[0].name, href: m.variants[0].href }));

  return {
    site: post.site,
    url: post.url,
    author: {
      ...post.author,
      avatarSrc: post.author.avatar
        ? inline(post.author.avatar, "avatar.jpg")
        : undefined,
    },
    text: post.text,
    media,
    zipName: safeFilename(`${post.author.handle}-${post.id}.zip`),
    photos,
  };
}
