import Link from "next/link";
import { Feedback } from "~/components/feedback";

export function SiteFooter() {
  return (
    <footer className="mx-auto mt-12 w-full max-w-6xl px-4 sm:px-6">
      <div className="flex flex-col gap-4 border-t border-line pt-8 pb-10 text-sm text-ink-2 sm:flex-row sm:items-center sm:justify-between">
        <p>
          Made by{" "}
          <a
            href="https://prudentbird.com"
            target="_blank"
            rel="noopener noreferrer"
            className="underline underline-offset-4 transition-colors hover:text-ink"
          >
            Prudent Bird
          </a>
        </p>
        <nav aria-label="Footer" className="flex items-center gap-6">
          <Feedback />
          <Link
            href="/privacy"
            className="py-1 transition-colors hover:text-ink"
          >
            Privacy
          </Link>
        </nav>
      </div>
    </footer>
  );
}
