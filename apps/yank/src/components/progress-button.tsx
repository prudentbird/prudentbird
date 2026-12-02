"use client";

import { CheckIcon, DownloadIcon, RotateCwIcon } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { Button } from "~/components/ui/button";
import { cn } from "~/lib/utils";

export type Progress = (fraction: number | null) => void;

type State =
  | { kind: "idle" }
  | { kind: "running"; fraction: number | null }
  | { kind: "done" }
  | { kind: "error"; message: string };

/**
 * A button that fills like a progress bar while it works, lands on a check,
 * then settles back. Errors stay visible with a retry until clicked again.
 */
export function ProgressButton({
  label,
  run,
  className,
  variant = "default",
}: {
  label: string;
  run: (progress: Progress, signal: AbortSignal) => Promise<void>;
  className?: string;
  variant?: "default" | "secondary";
}) {
  const [state, setState] = useState<State>({ kind: "idle" });
  const abort = useRef<AbortController | null>(null);

  useEffect(() => () => abort.current?.abort(), []);

  useEffect(() => {
    if (state.kind !== "done") return;
    const t = window.setTimeout(() => setState({ kind: "idle" }), 1800);
    return () => window.clearTimeout(t);
  }, [state.kind]);

  async function start() {
    if (state.kind === "running") {
      abort.current?.abort();
      setState({ kind: "idle" });
      return;
    }
    const controller = new AbortController();
    abort.current = controller;
    setState({ kind: "running", fraction: null });
    try {
      let last = -1;
      await run((fraction) => {
        // Re-render at most once per percent.
        const pct = fraction === null ? -1 : Math.floor(fraction * 100);
        if (pct === last) return;
        last = pct;
        setState({ kind: "running", fraction });
      }, controller.signal);
      if (!controller.signal.aborted) setState({ kind: "done" });
    } catch (e) {
      if (controller.signal.aborted) return;
      setState({
        kind: "error",
        message: e instanceof Error ? e.message : "The download failed.",
      });
    }
  }

  const running = state.kind === "running";
  const fraction = running ? state.fraction : state.kind === "done" ? 1 : 0;
  const pct = fraction === null ? null : Math.round(fraction * 100);

  return (
    <div className={cn("relative", className)}>
      <Button
        type="button"
        variant={variant}
        onClick={start}
        aria-label={
          running
            ? `${label}: ${pct === null ? "starting" : `${pct}%`}. Press to cancel.`
            : label
        }
        className={cn(
          "w-full min-w-32 tabular-nums",
          state.kind === "done" && "bg-primary text-primary-foreground",
        )}
      >
        <span
          aria-hidden
          className={cn(
            "absolute inset-0 origin-left bg-black/18 transition-transform duration-200 ease-out dark:bg-black/25",
            running && fraction === null && "progress-indeterminate",
          )}
          style={{ transform: `scaleX(${running ? (fraction ?? 0.3) : 0})` }}
        />
        <span className="relative flex items-center gap-2">
          {state.kind === "done" ? (
            <CheckIcon
              key="done"
              className="animate-in zoom-in-50 duration-300"
              strokeWidth={2.5}
            />
          ) : state.kind === "error" ? (
            <RotateCwIcon />
          ) : (
            <DownloadIcon className={cn(running && "animate-bounce-down")} />
          )}
          {state.kind === "done"
            ? "Saved"
            : state.kind === "error"
              ? "Retry"
              : running
                ? pct === null
                  ? "Starting"
                  : `${pct}%`
                : label}
        </span>
      </Button>
      <p aria-live="polite" className="sr-only">
        {state.kind === "done"
          ? "Saved."
          : state.kind === "error"
            ? state.message
            : ""}
      </p>
      {state.kind === "error" ? (
        <p className="absolute top-full right-0 z-10 mt-1.5 w-max max-w-64 rounded-lg border bg-popover px-2.5 py-1.5 text-xs text-destructive shadow-sm animate-in fade-in slide-in-from-top-1">
          {state.message}
        </p>
      ) : null}
    </div>
  );
}
