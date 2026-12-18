/**
 * Addresses the site may be reached at: SITE_URL plus TRUSTED_ORIGINS, a
 * comma-separated list of origins or host patterns for dev tunnels, e.g.
 * "https://stupid-force.outray.app,*.ngrok.app".
 */
export function allowedHosts(): string[] {
  return [
    process.env.SITE_URL!,
    ...(process.env.TRUSTED_ORIGINS ?? "").split(","),
  ]
    .map((entry) => entry.trim())
    .filter(Boolean)
    .map((entry) => (entry.includes("://") ? new URL(entry).host : entry));
}

function matches(host: string, pattern: string) {
  if (pattern.startsWith("*.")) return host.endsWith(pattern.slice(1));
  return host === pattern;
}

/** The given origin if the site is allowed to live there, else SITE_URL's. */
export function siteOrigin(candidate?: string | null): string {
  const fallback = new URL(process.env.SITE_URL!).origin;
  if (!candidate) return fallback;
  try {
    const url = new URL(candidate);
    if (url.protocol !== "https:" && url.protocol !== "http:") return fallback;
    return allowedHosts().some((p) => matches(url.host, p))
      ? url.origin
      : fallback;
  } catch {
    return fallback;
  }
}
