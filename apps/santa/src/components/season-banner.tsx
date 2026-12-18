"use client";

import Link from "next/link";
import { useQuery } from "convex/react";
import { api } from "~/convex/_generated/api";
import { Countdown } from "~/components/countdown";

/** The countdown while the shop is open; a nudge to the stocking once drawn. */
export function SeasonBanner() {
  const status = useQuery(api.christmas.status);
  if (!status) return <div className="h-[60px]" />;

  if (status.phase === "drawn") {
    return (
      <p className="text-lg">
        The draw is done.{" "}
        <Link
          href="/stocking"
          className="font-medium text-primary underline underline-offset-4"
        >
          Check your stocking
        </Link>
        .
      </p>
    );
  }

  if (status.phase === "closed") {
    return (
      <p className="text-lg text-muted-foreground">
        The shop opens again on 1 November.
      </p>
    );
  }

  return (
    <div className="flex flex-col items-center gap-2 sm:items-start">
      <Countdown to={status.drawAt} />
      <p className="text-sm text-muted-foreground">
        until the draw on Christmas morning
      </p>
    </div>
  );
}
