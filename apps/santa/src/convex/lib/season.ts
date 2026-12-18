/**
 * A season is one Christmas, keyed by year. Times are in West Africa Time
 * (UTC+1, no daylight saving).
 *
 * - Opens: 1 November, 00:00 WAT
 * - Draw:  25 December, 00:00 WAT — the shop closes and gifts are matched
 */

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

/** The season `now` belongs to: this year's until next November. */
export function seasonFor(now: number): number {
  const year = new Date(now + WAT_OFFSET_MS).getUTCFullYear();
  return now >= opensAt(year) ? year : year - 1;
}

export type SeasonPhase = "closed" | "open" | "drawn";

/** `closed` before the season opens, `drawn` after Christmas midnight. */
export function phaseAt(season: number, now: number): SeasonPhase {
  if (now < opensAt(season)) return "closed";
  if (now < drawAt(season)) return "open";
  return "drawn";
}
