"use client";

import { RotateCwIcon, TriangleAlertIcon } from "lucide-react";
import Link from "next/link";
import { Button, buttonVariants } from "~/components/ui/button";

export default function Error({
  retry,
}: {
  error: Error & { digest?: string };
  retry: () => void;
}) {
  return (
    <main className="mx-auto flex w-full max-w-md flex-col items-center px-4 pt-[16svh] text-center">
      <span className="grid size-12 place-items-center rounded-full bg-secondary text-muted-foreground">
        <TriangleAlertIcon className="size-5" />
      </span>
      <h1 className="mt-4 text-xl font-semibold tracking-tight">
        Something broke on our side
      </h1>
      <p className="mt-1.5 text-[15px] text-pretty text-muted-foreground">
        Try again. If it keeps happening, the post may be in a format Yank
        doesn&apos;t understand yet.
      </p>
      <div className="mt-6 flex flex-wrap justify-center gap-2">
        <Button onClick={() => retry()}>
          <RotateCwIcon />
          Try again
        </Button>
        <Link href="/" className={buttonVariants({ variant: "outline" })}>
          Start over
        </Link>
      </div>
    </main>
  );
}
