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

const TYPES: Record<string, string> = {
  jpg: "image/jpeg",
  png: "image/png",
  mp4: "video/mp4",
};

export function toFile(blob: Blob, name: string): File {
  const type = TYPES[name.split(".").pop()?.toLowerCase() ?? ""] ?? blob.type;
  return new File([blob], name, { type });
}

function canShareFiles(files: File[]): boolean {
  if (typeof navigator.canShare !== "function") return false;
  if (!window.matchMedia("(pointer: coarse)").matches) return false;
  try {
    return navigator.canShare({ files });
  } catch {
    return false;
  }
}

export async function deliver(
  files: File[],
  fallback: () => void | Promise<void>,
): Promise<void | (() => Promise<void>)> {
  if (!canShareFiles(files)) return void (await fallback());
  const refused = (e: unknown) =>
    e instanceof DOMException && e.name === "NotAllowedError";
  try {
    await navigator.share({ files });
  } catch (e) {
    if (!refused(e)) throw e;
    // A long fetch can outlast the tap's activation, so ask for a fresh tap.
    // Chromium also refuses files over its size cap, so download those.
    return async () => {
      try {
        await navigator.share({ files });
      } catch (e) {
        if (!refused(e)) throw e;
        await fallback();
      }
    };
  }
}
