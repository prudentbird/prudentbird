import {
  ExtractError,
  type Extractor,
  type Media,
  type Post,
  type Variant,
} from "./types";

/* The public syndication endpoint behind embedded posts. No auth; the token
 * is derived from the id the same way the embed script does it. */
export function syndicationToken(id: string): string {
  return ((Number(id) / 1e15) * Math.PI).toString(36).replace(/(0+|\.)/g, "");
}

interface XVariant {
  bitrate?: number;
  content_type: string;
  url: string;
}

interface XMedia {
  type: "photo" | "video" | "animated_gif";
  media_url_https: string;
  original_info?: { width: number; height: number };
  video_info?: { duration_millis?: number; variants: XVariant[] };
  ext_media_availability?: { status?: string };
}

interface XTweet {
  __typename?: string;
  id_str?: string;
  text?: string;
  display_text_range?: [number, number];
  user?: {
    name: string;
    screen_name: string;
    profile_image_url_https?: string;
  };
  mediaDetails?: XMedia[];
  quoted_tweet?: XTweet;
  tombstone?: { text?: { text?: string } };
}

function resolution(url: string): { width?: number; height?: number } {
  const m = url.match(/\/(\d{2,5})x(\d{2,5})\//);
  return m ? { width: Number(m[1]), height: Number(m[2]) } : {};
}

function label(width?: number, height?: number): string {
  if (!width || !height) return "MP4";
  return `${Math.min(width, height)}p`;
}

function photoMedia(m: XMedia): Media {
  const base = m.media_url_https;
  const ext = base.match(/\.(\w+)$/)?.[1] ?? "jpg";
  const stem = base.replace(/\.\w+$/, "");
  const { width, height } = m.original_info ?? {};
  const type = ext === "png" ? "image/png" : "image/jpeg";
  return {
    kind: "photo",
    thumbnail: `${stem}?format=${ext}&name=medium`,
    width,
    height,
    variants: [
      {
        quality: "Original",
        width,
        height,
        contentType: type,
        url: `${stem}?format=${ext}&name=orig`,
      },
      {
        quality: "Large",
        contentType: type,
        url: `${stem}?format=${ext}&name=large`,
      },
    ],
  };
}

function videoMedia(m: XMedia): Media {
  const mp4s = (m.video_info?.variants ?? []).filter(
    (v) => v.content_type === "video/mp4",
  );
  const variants: Variant[] = mp4s
    .map((v) => {
      const { width, height } = resolution(v.url);
      return {
        quality: m.type === "animated_gif" ? "GIF" : label(width, height),
        width: width ?? m.original_info?.width,
        height: height ?? m.original_info?.height,
        bitrate: v.bitrate || undefined,
        contentType: "video/mp4",
        url: v.url,
      };
    })
    .sort(
      (a, b) =>
        (b.bitrate ?? 0) - (a.bitrate ?? 0) ||
        (b.height ?? 0) - (a.height ?? 0),
    );
  return {
    kind: m.type === "animated_gif" ? "gif" : "video",
    thumbnail: m.media_url_https,
    width: m.original_info?.width,
    height: m.original_info?.height,
    durationMs: m.video_info?.duration_millis,
    variants,
  };
}

/** Text without the trailing t.co media links X appends. */
function cleanText(tweet: XTweet): string {
  const text = tweet.text ?? "";
  const [start, end] = tweet.display_text_range ?? [0, text.length];
  // display_text_range counts code points, not UTF-16 units.
  return Array.from(text)
    .slice(start, end)
    .join("")
    .replace(/\s*https:\/\/t\.co\/\w+$/, "")
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .trim();
}

function tombstoneError(text: string): ExtractError {
  const t = text.toLowerCase();
  if (t.includes("age") || t.includes("adult") || t.includes("sensitive")) {
    return new ExtractError("age_restricted", text);
  }
  if (
    t.includes("protected") ||
    t.includes("limits who can view") ||
    t.includes("suspended")
  ) {
    return new ExtractError("private", text);
  }
  return new ExtractError("not_found", text);
}

export function normalizeX(json: unknown, id: string): Post {
  const tweet = json as XTweet;
  if (!tweet || typeof tweet !== "object" || Object.keys(tweet).length === 0) {
    throw new ExtractError("not_found");
  }
  if (tweet.__typename === "TweetTombstone" || tweet.tombstone) {
    throw tombstoneError(tweet.tombstone?.text?.text ?? "");
  }
  if (tweet.__typename === "TweetUnavailable") {
    throw new ExtractError("private");
  }
  if (!tweet.user) throw new ExtractError("not_found");

  // A post that only quotes another post with media: use the quoted media.
  const source =
    tweet.mediaDetails?.length || !tweet.quoted_tweet?.mediaDetails?.length
      ? tweet
      : tweet.quoted_tweet;

  const media = (source.mediaDetails ?? [])
    .filter((m) => m.ext_media_availability?.status !== "Unavailable")
    .map((m) => (m.type === "photo" ? photoMedia(m) : videoMedia(m)))
    .filter((m) => m.variants.length > 0);

  if (media.length === 0) throw new ExtractError("no_media");

  const author = source.user ?? tweet.user;
  return {
    site: "x",
    id: source.id_str ?? id,
    url: `https://x.com/${author.screen_name}/status/${source.id_str ?? id}`,
    author: {
      name: author.name,
      handle: author.screen_name,
      avatar: author.profile_image_url_https?.replace("_normal.", "_bigger."),
    },
    text: cleanText(source),
    thumbnail: media[0]?.thumbnail,
    media,
  };
}

const TIMEOUT = 8000;

/** Fill in byte sizes with parallel HEADs. Best effort, never throws. */
async function addSizes(post: Post): Promise<void> {
  const jobs = post.media.flatMap((m) =>
    m.kind === "photo"
      ? []
      : m.variants.map(async (v) => {
          try {
            const res = await fetch(v.url, {
              method: "HEAD",
              signal: AbortSignal.timeout(1500),
            });
            const len = Number(res.headers.get("content-length"));
            if (res.ok && len > 0) v.size = len;
          } catch {}
        }),
  );
  await Promise.all(jobs);
}

export const x: Extractor = {
  site: "x",
  async extract(id) {
    const url = `https://cdn.syndication.twimg.com/tweet-result?id=${id}&token=${syndicationToken(id)}&lang=en`;
    let res: Response;
    try {
      res = await fetch(url, {
        headers: { accept: "application/json" },
        signal: AbortSignal.timeout(TIMEOUT),
        cache: "no-store",
      });
    } catch {
      throw new ExtractError("upstream", "X didn't respond");
    }
    if (res.status === 404) throw new ExtractError("not_found");
    if (res.status === 429) throw new ExtractError("rate_limited");
    if (!res.ok)
      throw new ExtractError("upstream", `X responded ${res.status}`);
    let json: unknown;
    try {
      json = await res.json();
    } catch {
      throw new ExtractError("upstream", "X sent something unexpected");
    }
    const post = normalizeX(json, id);
    await addSizes(post);
    return post;
  },
};
