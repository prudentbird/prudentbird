import { cn } from "~/lib/utils";

/**
 * A pull ring on a cord. The cord stretches and snaps back whenever a link
 * is yanked (see `.tug` in globals.css), driven by `data-tugging` on <html>.
 */
export function Logo({ className }: { className?: string }) {
  return (
    <span className={cn("inline-flex items-center gap-2", className)}>
      <svg
        viewBox="0 0 24 32"
        aria-hidden
        className="logo-cord h-7 w-auto origin-top text-primary"
      >
        <path
          d="M12 0v13"
          stroke="currentColor"
          strokeWidth="2.5"
          strokeLinecap="round"
        />
        <circle
          cx="12"
          cy="21"
          r="7"
          fill="none"
          stroke="currentColor"
          strokeWidth="3"
        />
      </svg>
      <span className="text-xl font-semibold tracking-[-0.04em]">yank</span>
    </span>
  );
}
