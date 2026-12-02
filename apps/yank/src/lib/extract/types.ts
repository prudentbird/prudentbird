export type Site = "x" | "tiktok";

export type MediaKind = "video" | "gif" | "photo";

export interface Variant {
  quality: string;
  width?: number;
  height?: number;
  bitrate?: number;
  size?: number;
  contentType: string;
  url: string;
}

export interface Media {
  kind: MediaKind;
  thumbnail: string;
  width?: number;
  height?: number;
  durationMs?: number;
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
  /** TikTok's tt_chain_token: its CDN refuses play URLs without it. */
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
