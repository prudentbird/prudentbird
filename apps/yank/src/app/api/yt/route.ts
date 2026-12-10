import { ExtractError } from "~/lib/extract/types";
import { youtubeVideo, type YouTubeStream } from "~/lib/extract/youtube";
import { safeFilename } from "~/lib/files";
import { clientIp, rateLimit } from "~/lib/rate-limit";

export const maxDuration = 300;

const CHUNK = 10 * 1024 * 1024;

function fail(status: number, message: string) {
  return new Response(message, {
    status,
    headers: {
      "content-type": "text/plain; charset=utf-8",
      "cache-control": "no-store",
    },
  });
}

async function find(
  id: string,
  itag: number,
  fresh: boolean,
): Promise<YouTubeStream | undefined> {
  const video = await youtubeVideo(id, { fresh });
  return video.streams.find((s) => s.itag === itag);
}

function chunk(url: string, start: number, end: number, signal: AbortSignal) {
  return fetch(url, {
    headers: { range: `bytes=${start}-${end}`, accept: "*/*" },
    signal,
    cache: "no-store",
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
      if (!stream) return fail(404, "That quality isn't available anymore.");
      const end = stream.size ? Math.min(CHUNK, stream.size) - 1 : CHUNK - 1;
      first = await chunk(stream.url, 0, end, request.signal);
      if (first.status !== 403) break;
    }
  } catch (e) {
    if (request.signal.aborted) return fail(499, "Cancelled.");
    if (e instanceof ExtractError)
      return fail(502, "YouTube didn't answer. Try again.");
    return fail(502, "The source didn't respond.");
  }

  if (!stream || !first?.body) return fail(502, "The source sent nothing.");
  if (first.status === 403)
    return fail(502, "YouTube refused the download. Try again shortly.");
  if (!first.ok) return fail(502, `The source responded ${first.status}.`);

  const total =
    stream.size ??
    (Number(first.headers.get("content-range")?.split("/")[1]) || undefined);
  const url = stream.url;
  const signal = request.signal;
  let body: ReadableStream<Uint8Array> = first.body;

  if (total && total > CHUNK) {
    const firstBody = first.body;
    body = new ReadableStream<Uint8Array>({
      async start(controller) {
        try {
          for await (const part of firstBody) controller.enqueue(part);
          for (let start = CHUNK; start < total; start += CHUNK) {
            const end = Math.min(start + CHUNK, total) - 1;
            const res = await chunk(url, start, end, signal);
            if (!res.ok || !res.body)
              throw new Error(`YouTube responded ${res.status}`);
            for await (const part of res.body) controller.enqueue(part);
          }
          controller.close();
        } catch (e) {
          controller.error(e);
        }
      },
    });
  }

  const headers = new Headers();
  headers.set(
    "content-type",
    stream.mime.startsWith("audio/")
      ? "audio/mp4"
      : stream.mime.split(";")[0] || "video/mp4",
  );
  if (total) headers.set("content-length", String(total));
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
