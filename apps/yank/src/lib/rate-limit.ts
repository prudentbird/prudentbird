import "server-only";

/*
 * A fixed-window counter per key, kept in memory. On Vercel each warm
 * instance has its own map, so this caps bursts from one client rather
 * than enforcing a global quota. That's the intent: cheap abuse protection
 * without a datastore.
 */

const windows = new Map<string, { start: number; count: number }>();

export function rateLimit(
  key: string,
  limit: number,
  windowMs = 60_000,
): boolean {
  const now = Date.now();
  const entry = windows.get(key);
  if (!entry || now - entry.start >= windowMs) {
    windows.set(key, { start: now, count: 1 });
    if (windows.size > 5_000) {
      for (const [k, v] of windows)
        if (now - v.start >= windowMs) windows.delete(k);
    }
    return true;
  }
  entry.count += 1;
  return entry.count <= limit;
}

export function clientIp(headers: Headers): string {
  return (
    headers.get("x-real-ip") ??
    headers.get("x-forwarded-for")?.split(",")[0]?.trim() ??
    "local"
  );
}
