import Link from "next/link";
import { buttonVariants } from "~/components/ui/button";

export default function NotFound() {
  return (
    <main className="mx-auto flex w-full max-w-md flex-col items-center px-4 pt-[16svh] text-center">
      <p className="text-sm text-muted-foreground tabular-nums">404</p>
      <h1 className="mt-2 text-xl font-semibold tracking-tight">
        Nothing to yank here
      </h1>
      <p className="mt-1.5 text-[15px] text-pretty text-muted-foreground">
        This page doesn&apos;t exist. Paste a post link on the home page
        instead.
      </p>
      <Link href="/" className={buttonVariants({ className: "mt-6" })}>
        Paste a link
      </Link>
    </main>
  );
}
