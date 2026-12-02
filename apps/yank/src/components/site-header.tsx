import Link from "next/link";
import { Logo } from "~/components/logo";
import { ThemeToggle } from "~/components/theme-toggle";

export function SiteHeader() {
  return (
    <header className="mx-auto flex w-full max-w-3xl items-center justify-between pr-[max(1rem,env(safe-area-inset-right))] pl-[max(1rem,env(safe-area-inset-left))] pt-[max(0.75rem,env(safe-area-inset-top))]">
      <Link
        href="/"
        aria-label="Yank home"
        className="-mx-2 flex min-h-11 items-center rounded-full px-2"
      >
        <Logo />
      </Link>
      <ThemeToggle />
    </header>
  );
}
