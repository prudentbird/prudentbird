"use client";

import {
  useEffect,
  useId,
  useRef,
  useState,
  useSyncExternalStore,
} from "react";
import { CopyButton } from "~/components/copy-button";
import { ProgressButton } from "~/components/progress-button";
import {
  deliver,
  fetchWithProgress,
  formatBytes,
  pipeWithProgress,
  saveBlob,
  toFile,
  typeOf,
} from "~/lib/download";
import { joinTracks, joinTracksTo, pullAudio } from "~/lib/mux";
import type { MediaView, VariantView } from "~/lib/present";
import { STREAM_OVER, openBigFile } from "~/lib/sink";
import { cn } from "~/lib/utils";

const REDUCED = "(prefers-reduced-motion: reduce)";

function useReducedMotion(): boolean {
  return useSyncExternalStore(
    (cb) => {
      const mq = window.matchMedia(REDUCED);
      mq.addEventListener("change", cb);
      return () => mq.removeEventListener("change", cb);
    },
    () => window.matchMedia(REDUCED).matches,
    () => false,
  );
}

async function fetchJoined(
  variant: VariantView & { audio: { href: string } },
  progress: (fraction: number | null) => void,
  signal: AbortSignal,
): Promise<Blob> {
  const got = [0, 0];
  const totals: (number | null)[] = [null, null];
  const report = (i: number) => (received: number, total: number | null) => {
    got[i] = received;
    totals[i] = total;
    const [a, b] = totals;
    progress(a && b ? ((got[0] + got[1]) / (a + b)) * 0.97 : null);
  };
  const [video, audio] = await Promise.all([
    fetchWithProgress(variant.href, report(0), signal),
    fetchWithProgress(variant.audio.href, report(1), signal),
  ]);
  progress(null);
  return joinTracks(video, audio, signal);
}

function Preview({ media }: { media: MediaView }) {
  const reduced = useReducedMotion();
  const autoLoop = media.kind === "gif" && !reduced;
  const video = useRef<HTMLVideoElement>(null);

  useEffect(() => {
    if (autoLoop) video.current?.play().catch(() => {});
    else if (media.kind === "gif") video.current?.pause();
  }, [autoLoop, media.kind, media.preview]);
  const ratio =
    media.width && media.height
      ? `${media.width} / ${media.height}`
      : undefined;
  if (media.embed) {
    return (
      <div
        className="relative w-full overflow-hidden rounded-t-[calc(var(--radius-2xl)-1px)] bg-secondary"
        style={{ aspectRatio: ratio ?? "16 / 9", maxHeight: "70svh" }}
      >
        <iframe
          src={media.embed}
          title={media.label}
          loading="lazy"
          allow="encrypted-media; picture-in-picture; fullscreen"
          referrerPolicy="strict-origin-when-cross-origin"
          className="absolute inset-0 size-full"
        />
      </div>
    );
  }
  return (
    <div
      className="relative flex max-h-[70svh] w-full items-center justify-center overflow-hidden rounded-t-[calc(var(--radius-2xl)-1px)] bg-secondary"
      style={{
        aspectRatio: ratio ?? (media.kind === "photo" ? "1 / 1" : "16 / 9"),
      }}
    >
      {media.kind === "photo" ? (
        <img
          src={media.preview}
          alt={media.label}
          referrerPolicy="no-referrer"
          decoding="async"
          className="size-full object-contain"
        />
      ) : (
        <video
          ref={video}
          src={media.preview}
          poster={media.poster}
          aria-label={media.label}
          controls={!autoLoop}
          loop={media.kind === "gif"}
          muted={media.kind === "gif"}
          playsInline
          preload="metadata"
          className="size-full object-contain"
        />
      )}
    </div>
  );
}

export function MediaCard({ media }: { media: MediaView }) {
  const [selected, setSelected] = useState(media.selected);
  const group = useId();
  const variant = media.variants[selected] ?? media.variants[0];
  const many = media.variants.length > 1;

  return (
    <figure className="rounded-2xl border bg-card">
      <Preview media={media} />
      <figcaption className="flex flex-wrap items-center gap-2 p-2">
        {many ? (
          <div
            role="radiogroup"
            aria-label={`${media.label} quality`}
            className="-my-1 flex w-full min-w-0 gap-1 overflow-x-auto py-1 [scrollbar-width:none] sm:w-auto sm:flex-1"
          >
            {media.variants.map((v, i) => {
              const size = formatBytes(v.size);
              const id = `${group}-${i}`;
              return (
                <label
                  key={v.href}
                  htmlFor={id}
                  className={cn(
                    "relative flex min-h-11 shrink-0 cursor-pointer items-center gap-1.5 rounded-full px-3.5 text-sm transition-colors select-none",
                    "has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-ring",
                    i === selected
                      ? "bg-foreground text-background"
                      : "text-muted-foreground hover:bg-secondary hover:text-foreground",
                  )}
                >
                  <input
                    id={id}
                    type="radio"
                    name={group}
                    value={i}
                    checked={i === selected}
                    onChange={() => setSelected(i)}
                    className="sr-only"
                  />
                  <span className="font-medium">{v.quality}</span>
                  {size ? (
                    <span className="text-xs tabular-nums opacity-70">
                      {size}
                    </span>
                  ) : null}
                </label>
              );
            })}
          </div>
        ) : (
          <p className="flex min-h-11 items-center gap-1.5 px-3 text-sm">
            <span className="font-medium">{variant.quality}</span>
            {formatBytes(variant.size) ? (
              <span className="text-xs text-muted-foreground tabular-nums">
                {formatBytes(variant.size)}
              </span>
            ) : null}
          </p>
        )}
        <div
          className={cn(
            "ml-auto flex items-center gap-1",
            many && "w-full sm:w-auto",
          )}
        >
          {variant.copy ? (
            <CopyButton
              value={variant.copy}
              label={
                variant.copyIsProxy ? "Copy download link" : "Copy file link"
              }
            />
          ) : null}
          <ProgressButton
            key={variant.href}
            label="Download"
            className={cn(many && "flex-1 sm:flex-none")}
            run={async (progress, signal) => {
              const file =
                (variant.size ?? 0) > STREAM_OVER
                  ? await openBigFile(
                      variant.name,
                      typeOf(variant.name) ?? "video/mp4",
                      signal,
                    )
                  : null;
              if (file && variant.audio)
                return joinTracksTo(variant.href, variant.audio.href, file, {
                  durationMs: media.durationMs,
                  progress,
                  signal,
                });
              if (file)
                return pipeWithProgress(
                  variant.href,
                  file,
                  (got, total) => progress(total ? got / total : null),
                  signal,
                );
              if (variant.audio) {
                const blob = await fetchJoined(
                  { ...variant, audio: variant.audio },
                  progress,
                  signal,
                );
                signal.throwIfAborted();
                return deliver([toFile(blob, variant.name)], () =>
                  saveBlob(blob, variant.name),
                );
              }
              if (variant.soundOnly) {
                const video = await fetchWithProgress(
                  variant.href,
                  (got, total) => progress(total ? (got / total) * 0.97 : null),
                  signal,
                );
                progress(null);
                const blob = await pullAudio(video, signal);
                signal.throwIfAborted();
                return deliver([toFile(blob, variant.name)], () =>
                  saveBlob(blob, variant.name),
                );
              }
              const blob = await fetchWithProgress(
                variant.href,
                (got, total) => progress(total ? got / total : null),
                signal,
              );
              return deliver([toFile(blob, variant.name)], () =>
                saveBlob(blob, variant.name),
              );
            }}
          />
        </div>
      </figcaption>
    </figure>
  );
}
