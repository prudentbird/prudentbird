export type Site = "x" | "tiktok" | "youtube";

export const SITE_NAMES: Record<Site, string> = {
  x: "X",
  tiktok: "TikTok",
  youtube: "YouTube",
};

export type MediaKind = "video" | "gif" | "photo";

export interface Variant {
  quality: string;
  width?: number;
  height?: number;
  bitrate?: number;
  size?: number;
  contentType: string;
  url: string;
  stream?: { format: string; audio?: string };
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
  token?: string;
}

export type ExtractErrorCode =
  | "invalid_link"
  | "unsupported_site"
  | "not_found"
  | "private"
  | "age_restricted"
  | "no_media"
  | "live"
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
