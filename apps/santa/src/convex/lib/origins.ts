/**
 * Hosts the site may be reached at: SITE_URL plus TRUSTED_ORIGINS, a
 * comma-separated list of origins or host patterns for dev tunnels, e.g.
 * "https://my-tunnel.example.app,*.ngrok.app".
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
