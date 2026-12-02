import "server-only";
import { cache } from "react";
import { parseLink } from "./link";
import { resolveShortLink, tiktok } from "./tiktok";
import { ExtractError, type Post } from "./types";
import { x } from "./x";

export * from "./types";
export { parseLink } from "./link";

export type ExtractResult =
  { ok: true; post: Post } | { ok: false; code: ExtractError["code"] };

/**
 * Resolve whatever the user pasted into a normalized post. Expected
 * failures come back as a code instead of throwing, so the page can render
 * them; anything else is a bug and goes to the error boundary.
 */
export const extract = cache(async (input: string): Promise<ExtractResult> => {
  const link = parseLink(input);
  if (!link.ok) return { ok: false, code: link.reason };
  try {
    if (link.site === "x") return { ok: true, post: await x.extract(link.id) };
    const id = link.id ?? (await resolveShortLink(link.url)).id;
    return { ok: true, post: await tiktok.extract(id) };
  } catch (e) {
    if (e instanceof ExtractError) {
      if (e.code === "upstream")
        console.warn(`[yank] ${link.site}: ${e.message}`);
      return { ok: false, code: e.code };
    }
    throw e;
  }
});
