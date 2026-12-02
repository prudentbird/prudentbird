export type Site = "x" | "tiktok";

export type MediaKind = "video" | "gif" | "photo";

export interface Variant {
  /** Short label shown in the picker: "1080p", "720p · HEVC", "Original". */
  quality: string;
  width?: number;
  height?: number;
  /** Bits per second, when the source reports it. */
  bitrate?: number;
  /** Bytes, when known up front. */
  size?: number;
  contentType: string;
  url: string;
}

export interface Media {
  kind: MediaKind;
  /** Poster for videos, the image itself (small) for photos. */
  thumbnail: string;
  width?: number;
  height?: number;
  durationMs?: number;
  /** Best first. The first entry is the default choice. */
  variants: Variant[];
}

export interface Author {
  name: string;
  handle: string;
  avatar?: string;
}

export interface Post {
  site: Site;
  id: string;
  url: string;
  author: Author;
  text: string;
  thumbnail?: string;
  media: Media[];
  /**
   * Session token some CDNs need alongside the media URL (TikTok's
   * tt_chain_token). It's anonymous and tied to the signed URLs.
   */
  token?: string;
}

export type ExtractErrorCode =
  | "invalid_link"
  | "unsupported_site"
  | "not_found"
  | "private"
  | "age_restricted"
  | "no_media"
  | "rate_limited"
  | "upstream";

export class ExtractError extends Error {
  constructor(
    readonly code: ExtractErrorCode,
    message?: string,
  ) {
    super(message ?? code);
    this.name = "ExtractError";
  }
}

export interface Extractor {
  site: Site;
  extract(id: string, options?: { url?: string }): Promise<Post>;
}
