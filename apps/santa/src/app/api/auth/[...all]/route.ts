import { handler } from "~/lib/auth-server";

/**
 * Next.js reports request.url as the dev server's own address even behind a
 * tunnel, so rebuild it from the forwarded host. Convex only honours hosts
 * listed in SITE_URL / TRUSTED_ORIGINS, so a spoofed header gets the fallback.
 */
async function withVisitorHost(request: Request) {
  const host =
    request.headers.get("x-forwarded-host") ?? request.headers.get("host");
  if (!host) return request;
  const original = new URL(request.url);
  const forwarded = request.headers.get("x-forwarded-proto");
  const proto =
    forwarded === "http" || forwarded === "https"
      ? forwarded
      : original.protocol.slice(0, -1);
  // Build from scratch: assigning url.host would keep the dev server's port.
  const url = new URL(
    `${proto}://${host}${original.pathname}${original.search}`,
  );
  if (url.toString() === request.url) return request;
  const hasBody = request.method !== "GET" && request.method !== "HEAD";
  return new Request(url, {
    method: request.method,
    headers: request.headers,
    body: hasBody ? await request.arrayBuffer() : undefined,
  });
}

export const GET = async (request: Request) =>
  handler.GET(await withVisitorHost(request));
export const POST = async (request: Request) =>
  handler.POST(await withVisitorHost(request));
