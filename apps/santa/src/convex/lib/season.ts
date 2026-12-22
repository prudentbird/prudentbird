const WAT_OFFSET_MS = 60 * 60 * 1000;

function watMidnight(year: number, monthIndex: number, day: number): number {
  return Date.UTC(year, monthIndex, day) - WAT_OFFSET_MS;
}

export function opensAt(season: number): number {
  return watMidnight(season, 10, 1);
}

export function drawAt(season: number): number {
  return watMidnight(season, 11, 25);
}

export function seasonFor(now: number): number {
  const year = new Date(now + WAT_OFFSET_MS).getUTCFullYear();
  return now >= opensAt(year) ? year : year - 1;
}

export type SeasonPhase = "closed" | "open" | "drawn";

export function phaseAt(season: number, now: number): SeasonPhase {
  if (now < opensAt(season)) return "closed";
  if (now < drawAt(season)) return "open";
  return "drawn";
}
