"use client";

import Link from "next/link";
import { useQuery } from "convex/react";
import { api } from "~/convex/_generated/api";
import { useNow } from "~/hooks/use-now";
import { useMounted } from "~/hooks/use-mounted";

function until(ms: number) {
  const minutes = Math.max(0, Math.floor(ms / 60_000));
  const days = Math.floor(minutes / 1440);
  const hours = Math.floor((minutes % 1440) / 60);
  const mins = minutes % 60;
  const unit = (n: number, word: string) => `${n} ${word}${n === 1 ? "" : "s"}`;
  if (days > 0) return `${unit(days, "day")}, ${unit(hours, "hour")}`;
  if (hours > 0) return `${unit(hours, "hour")}, ${unit(mins, "minute")}`;
  return unit(mins, "minute");
}

/** Where the season is: counting down to the swap, swapped, or closed. */
export function SeasonLine() {
  const status = useQuery(api.christmas.status);
  const now = useNow(30_000);
  const mounted = useMounted();

  if (!status || !mounted) return <span className="h-6" />;
  if (status.phase === "drawn") {
    return (
      <Link
        href="/stocking"
        className="text-[15px] text-ink-2 underline underline-offset-4 hover:text-ink"
      >
        The swap is done. Open your stocking
      </Link>
    );
  }
  if (status.phase === "closed") {
    return (
      <span className="text-[15px] text-ink-2">Opens again on 1 November</span>
    );
  }
  return (
    <span className="text-[15px] text-ink-2">
      Swap in{" "}
      <span className="font-medium text-ink tabular-nums">
        {until(status.drawAt - now)}
      </span>
    </span>
  );
}
