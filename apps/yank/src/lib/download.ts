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
    throw new DownloadError(NETWORK);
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
    throw new DownloadError(NETWORK);
  }
  return new Blob(chunks, { type });
}

const NETWORK = "Network error. Check your connection and try again.";

function totalOf(res: Response): number | null {
  const range = res.headers.get("content-range")?.match(/\/(\d+)$/);
  if (range) return Number(range[1]);
  return Number(res.headers.get("content-length")) || null;
}

function pause(ms: number, signal?: AbortSignal): Promise<void> {
  return new Promise((resolve, reject) => {
    const t = window.setTimeout(resolve, ms);
    signal?.addEventListener(
      "abort",
      () => {
        window.clearTimeout(t);
        reject(signal.reason);
      },
      { once: true },
    );
  });
}

export async function pipeWithProgress(
  href: string,
  writable: WritableStream<Uint8Array>,
  onProgress: (received: number, total: number | null) => void,
  signal?: AbortSignal,
): Promise<void> {
  const writer = writable.getWriter();
  let received = 0;
  let total: number | null = null;
  let misses = 0;
  const retry = async (e: unknown) => {
    if (signal?.aborted) throw e;
    if (++misses > 5) throw new DownloadError(NETWORK);
    await pause(1000 * misses, signal);
  };
  try {
    onProgress(0, null);
    while (total === null || received < total) {
      let res: Response;
      try {
        res = await fetch(href, {
          signal,
          headers: received ? { range: `bytes=${received}-` } : undefined,
        });
      } catch (e) {
        await retry(e);
        continue;
      }
      if (!res.ok || !res.body) {
        const text = await res.text().catch(() => "");
        throw new DownloadError(
          text.slice(0, 160) || "The download failed. Try again.",
          res.status,
        );
      }
      if (received && res.status !== 206) {
        await res.body.cancel();
        throw new DownloadError("The download broke off. Try again.");
      }
      total ??= totalOf(res);
      const reader = res.body.getReader();
      const before = received;
      let ended = false;
      for (;;) {
        let chunk: ReadableStreamReadResult<Uint8Array>;
        try {
          chunk = await reader.read();
        } catch (e) {
          await retry(e);
          break;
        }
        if (chunk.done) {
          ended = true;
          break;
        }
        await writer.write(chunk.value);
        received += chunk.value.length;
        misses = 0;
        onProgress(received, total);
      }
      if (ended && total === null) break;
      if (ended && received === before)
        await retry(new DownloadError("The download broke off. Try again."));
    }
    await writer.close();
  } catch (e) {
    await writer.abort(e).catch(() => {});
    throw e;
  }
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
  webm: "video/webm",
  m4a: "audio/mp4",
};

export function typeOf(name: string): string | undefined {
  return TYPES[name.split(".").pop()?.toLowerCase() ?? ""];
}

export function toFile(blob: Blob, name: string): File {
  return new File([blob], name, { type: typeOf(name) ?? blob.type });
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
