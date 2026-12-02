"use client";

import { useOptimistic } from "react";
import { LinkForm } from "~/components/link-form";
import { cn } from "~/lib/utils";

/**
 * The headline and paste field. The link being yanked is held optimistically,
 * so the headline folds away the moment you submit instead of after the
 * server answers, and unfolds the moment you clear.
 */
export function Hero({ initialUrl }: { initialUrl?: string }) {
  const [activeUrl, setActiveUrl] = useOptimistic(initialUrl);
  const active = !!activeUrl;

  return (
    <section
      className={cn(
        "mx-auto max-w-xl transition-[padding] duration-500 ease-out-quint",
        active ? "pt-4 sm:pt-8" : "pt-[14svh] sm:pt-[18svh]",
      )}
    >
      <div
        className={cn(
          "grid transition-[grid-template-rows,opacity] duration-500 ease-out-quint",
          active ? "grid-rows-[0fr] opacity-0" : "grid-rows-[1fr] opacity-100",
        )}
      >
        {/* Collapsed once a link is in: hidden from AT and tab order. */}
        <div
          className="overflow-hidden"
          inert={active}
          aria-hidden={active ? true : undefined}
        >
          <h1 className="pb-8 text-[clamp(2.25rem,9vw,3.75rem)] leading-[0.95] font-semibold tracking-[-0.045em] text-balance">
            Paste a link.
            <br />
            <span className="text-muted-foreground">Keep the file.</span>
          </h1>
        </div>
      </div>
      {active ? <h1 className="sr-only">Media in this post</h1> : null}
      <LinkForm
        initialUrl={initialUrl}
        activeUrl={activeUrl}
        onNavigate={setActiveUrl}
      />
    </section>
  );
}
