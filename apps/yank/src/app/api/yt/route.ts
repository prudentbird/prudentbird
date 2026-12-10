import { ExtractError } from "~/lib/extract/types";
import { youtubeVideo, type YouTubeStream } from "~/lib/extract/youtube";
import { safeFilename } from "~/lib/files";
import { clientIp, rateLimit } from "~/lib/rate-limit";

export const maxDuration = 300;

const CHUNK = 10 * 1024 * 1024;

function fail(status: number, message: string, reason?: string) {
  const headers: Record<string, string> = {
    "content-type": "text/plain; charset=utf-8",
    "cache-control": "no-store",
  };
  if (reason)
    headers["x-yank-reason"] = reason
      .replace(/[^\x20-\x7e]/g, "")
      .slice(0, 200);
  return new Response(message, { status, headers });
}

async function find(
  id: string,
  itag: number,
  fresh: boolean,
): Promise<YouTubeStream | undefined> {
  const video = await youtubeVideo(id, { fresh });
  return video.streams.find((s) => s.itag === itag);
}

class UnexpectedRange extends Error {}

async function ready(stream: YouTubeStream, signal: AbortSignal) {
  const wait = Math.min((stream.availableAt ?? 0) - Date.now(), 15_000);
  if (wait <= 0) return;
  await new Promise<void>((resolve, reject) => {
    const t = setTimeout(resolve, wait + 250);
    signal.addEventListener(
      "abort",
      () => {
        clearTimeout(t);
        reject(signal.reason);
      },
      { once: true },
    );
  });
}

async function chunk(
  stream: YouTubeStream,
  start: number,
  end: number,
  signal: AbortSignal,
): Promise<Response> {
  const res = await fetch(stream.url, {
    headers: {
      ...stream.headers,
      range: `bytes=${start}-${end}`,
      accept: "*/*",
    },
    signal,
    cache: "no-store",
  });
  if (res.status === 403) return res;
  const range = res.headers.get("content-range") ?? "";
  const m = range.match(/^bytes (\d+)-(\d+)\/(\d+)$/);
  const total = Number(m?.[3]);
  if (
    res.status !== 206 ||
    !m ||
    Number(m[1]) !== start ||
    Number(m[2]) !== Math.min(end, total - 1)
  ) {
    await res.body?.cancel();
    throw new UnexpectedRange(`YouTube sent ${res.status} ${range}`.trim());
  }
  return res;
}

function totalOf(res: Response): number | undefined {
  return Number(res.headers.get("content-range")?.split("/")[1]) || undefined;
}

function rangedBody(
  stream: YouTubeStream,
  total: number,
  first: Response,
  signal: AbortSignal,
): ReadableStream<Uint8Array> {
  const abort = new AbortController();
  const linked = AbortSignal.any([signal, abort.signal]);
  let reader = first.body!.getReader();
  let next = Math.min(CHUNK, total);

  return new ReadableStream<Uint8Array>({
    async pull(controller) {
      try {
        for (;;) {
          const { done, value } = await reader.read();
          if (!done) {
            controller.enqueue(value);
            return;
          }
          if (next >= total) {
            controller.close();
            return;
          }
          const end = Math.min(next + CHUNK, total) - 1;
          const res = await chunk(stream, next, end, linked);
          if (!res.body) throw new Error(`YouTube responded ${res.status}`);
          if (res.status === 403) {
            await res.body.cancel();
            throw new Error("YouTube refused the rest of the file");
          }
          reader = res.body.getReader();
          next = end + 1;
        }
      } catch (e) {
        abort.abort();
        controller.error(e);
      }
    },
    async cancel(reason) {
      abort.abort(reason);
      await reader.cancel(reason).catch(() => {});
    },
  });
}

export async function GET(request: Request) {
  if (!rateLimit(`file:${clientIp(request.headers)}`, 240)) {
    return fail(429, "Too many requests. Try again in a minute.");
  }

  const params = new URL(request.url).searchParams;
  const id = params.get("v") ?? "";
  const itag = Number(params.get("i"));
  if (!/^[\w-]{11}$/.test(id) || !Number.isInteger(itag) || itag <= 0)
    return fail(400, "That isn't a YouTube file.");
  const name = safeFilename(params.get("n") ?? "yank");

  let stream: YouTubeStream | undefined;
  let first: Response | undefined;
  try {
    for (const fresh of [false, true]) {
      stream = await find(id, itag, fresh);
      if (!stream) {
        if (fresh) return fail(404, "That quality isn't available anymore.");
        continue;
      }
      const end = stream.size ? Math.min(CHUNK, stream.size) - 1 : CHUNK - 1;
      await ready(stream, request.signal);
      first = await chunk(stream, 0, end, request.signal);
      if (first.status !== 403) break;
      await first.body?.cancel();
    }
  } catch (e) {
    if (request.signal.aborted) return fail(499, "Cancelled.");
    const reason = e instanceof Error ? e.message : String(e);
    console.warn(`[yank] yt ${id}/${itag}: ${reason}`);
    if (e instanceof ExtractError && e.code === "upstream")
      return fail(502, "YouTube didn't answer. Try again.", reason);
    if (e instanceof ExtractError)
      return fail(404, "That video isn't available anymore.");
    if (e instanceof UnexpectedRange)
      return fail(502, "YouTube sent the file in an unexpected way.");
    return fail(502, "The source didn't respond.");
  }

  if (!stream || !first?.body) return fail(502, "The source sent nothing.");
  if (first.status === 403)
    return fail(502, "YouTube refused the download. Try again shortly.");

  const total = totalOf(first) ?? stream.size;
  if (!total) {
    await first.body.cancel();
    return fail(502, "YouTube didn't say how big the file is.");
  }
  const body =
    total > CHUNK
      ? rangedBody(stream, total, first, request.signal)
      : first.body;

  const headers = new Headers();
  headers.set(
    "content-type",
    stream.mime.split(";")[0] || (stream.hasVideo ? "video/mp4" : "audio/mp4"),
  );
  headers.set("content-length", String(total));
  const disposition = params.get("dl") === "1" ? "attachment" : "inline";
  headers.set(
    "content-disposition",
    `${disposition}; filename="${name}"; filename*=UTF-8''${encodeURIComponent(name)}`,
  );
  headers.set("cache-control", "private, max-age=3600");
  headers.set("x-content-type-options", "nosniff");
  headers.set("cross-origin-resource-policy", "same-origin");

  return new Response(body, { status: 200, headers });
}
