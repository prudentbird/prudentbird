"use client";

import { useId, useState, useSyncExternalStore } from "react";
import { CopyButton } from "~/components/copy-button";
import { ProgressButton } from "~/components/progress-button";
import { fetchWithProgress, formatBytes, saveBlob } from "~/lib/download";
import type { MediaView } from "~/lib/present";
import { cn } from "~/lib/utils";

/** Files past this go through a plain navigation so the browser streams them to disk. */
const IN_MEMORY_LIMIT = 300 * 1024 * 1024;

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

function Preview({ media }: { media: MediaView }) {
  const reduced = useReducedMotion();
  // GIFs loop silently, unless motion is reduced: then they wait for play.
  const autoLoop = media.kind === "gif" && !reduced;
  const ratio =
    media.width && media.height
      ? `${media.width} / ${media.height}`
      : undefined;
  return (
    <div
      className="relative flex max-h-[70svh] w-full items-center justify-center overflow-hidden bg-secondary"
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
          src={media.preview}
          poster={media.poster}
          aria-label={media.label}
          controls={!autoLoop}
          autoPlay={autoLoop}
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
  const [selected, setSelected] = useState(0);
  const group = useId();
  const variant = media.variants[selected] ?? media.variants[0];
  const many = media.variants.length > 1;

  return (
    <figure className="overflow-hidden rounded-2xl border bg-card">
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
                    <span className="font-mono text-xs opacity-70">{size}</span>
                  ) : null}
                </label>
              );
            })}
          </div>
        ) : (
          <p className="flex min-h-11 items-center gap-1.5 px-3 text-sm">
            <span className="font-medium">{variant.quality}</span>
            {formatBytes(variant.size) ? (
              <span className="font-mono text-xs text-muted-foreground">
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
          <CopyButton
            value={variant.copy}
            label={
              variant.copyIsProxy ? "Copy download link" : "Copy file link"
            }
          />
          <ProgressButton
            label="Download"
            className={cn(many && "flex-1 sm:flex-none")}
            run={async (progress, signal) => {
              if ((variant.size ?? 0) > IN_MEMORY_LIMIT) {
                window.location.href = variant.href;
                return;
              }
              const blob = await fetchWithProgress(
                variant.href,
                (got, total) => progress(total ? got / total : null),
                signal,
              );
              saveBlob(blob, variant.name);
            }}
          />
        </div>
      </figcaption>
    </figure>
  );
}
