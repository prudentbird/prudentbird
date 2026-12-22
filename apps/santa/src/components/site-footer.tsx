import Link from "next/link";
import { Feedback } from "~/components/feedback";

export function SiteFooter() {
  return (
    <footer className="mx-auto w-full max-w-6xl px-4 py-10 text-sm text-ink-3 sm:px-6">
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
        .{" "}
        <Link
          href="/privacy"
          className="underline underline-offset-4 transition-colors hover:text-ink"
        >
          Privacy
        </Link>
        {" · "}
        <Feedback />
      </p>
    </footer>
  );
}
