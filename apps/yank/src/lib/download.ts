export class DownloadError extends Error {
  constructor(
    message: string,
    readonly status?: number,
  ) {
    super(message);
    this.name = "DownloadError";
  }
}

export async function fetchWithProgress(
  href: string,
  onProgress: (received: number, total: number | null) => void,
  signal?: AbortSignal,
): Promise<Blob> {
  let res: Response;
  try {
    res = await fetch(href, { signal });
  } catch (e) {
    if (signal?.aborted) throw e;
    throw new DownloadError(
      "Network error. Check your connection and try again.",
    );
  }
  if (!res.ok) {
    const text = await res.text().catch(() => "");
    throw new DownloadError(
      text.slice(0, 160) || "The download failed. Try again.",
      res.status,
    );
  }
  const total = Number(res.headers.get("content-length")) || null;
  const type = res.headers.get("content-type") ?? "application/octet-stream";
  if (!res.body) return res.blob();

  const reader = res.body.getReader();
  const chunks: Uint8Array<ArrayBuffer>[] = [];
  let received = 0;
  onProgress(0, total);
  try {
    for (;;) {
      const { done, value } = await reader.read();
      if (done) break;
      chunks.push(value);
      received += value.length;
      onProgress(received, total);
    }
  } catch (e) {
    if (signal?.aborted) throw e;
    throw new DownloadError(
      "Network error. Check your connection and try again.",
    );
  }
  return new Blob(chunks, { type });
}

export function saveBlob(blob: Blob, name: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = name;
  a.rel = "noopener";
  document.body.append(a);
  a.click();
  a.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 30_000);
}

export function formatBytes(bytes?: number): string | null {
  if (!bytes || bytes <= 0) return null;
  if (bytes < 1023.5 * 1024)
    return `${Math.max(1, Math.round(bytes / 1024))} KB`;
  const mb = bytes / (1024 * 1024);
  return `${mb < 10 ? mb.toFixed(1) : Math.round(mb)} MB`;
}
