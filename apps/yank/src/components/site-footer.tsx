import { HeartIcon } from "lucide-react";

export function SiteFooter() {
  return (
    <footer className="mx-auto w-full max-w-3xl pr-[max(1rem,env(safe-area-inset-right))] pl-[max(1rem,env(safe-area-inset-left))] pt-6 pb-[max(1.25rem,env(safe-area-inset-bottom))] text-center text-[13px] text-muted-foreground/80">
      made with{" "}
      <HeartIcon
        role="img"
        aria-label="love"
        className="inline size-3.5 -translate-y-px fill-current align-middle"
      />{" "}
      by{" "}
      <a
        href="https://prudentbird.com"
        target="_blank"
        rel="noopener noreferrer"
        className="inline-flex min-h-11 items-center rounded-sm underline underline-offset-4 transition-colors hover:text-foreground"
      >
        prudentbird
      </a>
    </footer>
  );
}
