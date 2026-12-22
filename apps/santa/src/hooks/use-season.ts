"use client";

import { useQuery } from "convex/react";
import { api } from "~/convex/_generated/api";
import { drawAt, phaseAt, seasonFor } from "~/convex/lib/season";
import { useNow } from "~/hooks/use-now";

export function useSeason() {
  const now = useNow(15_000);
  const season = seasonFor(now);
  const status = useQuery(api.christmas.status, { season });
  return {
    season,
    phase: status ? phaseAt(season, now, status.drawn) : undefined,
    untilDraw: drawAt(season) - now,
  };
}
