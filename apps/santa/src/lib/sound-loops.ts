/**
 * Where each gift's recording repeats, in seconds. Anything before `start`
 * plays once, like the click that switches the fairy lights on. The files carry
 * on a little past the loop, so the seam can't be heard.
 */
export const LOOPS: Record<string, { start: number; length: number }> = {
  lollipop: { start: 0.25, length: 9.5 },
  "candy-cane": { start: 0.25, length: 8.0 },
  gingerbread: { start: 0.25, length: 7.8 },
  "hot-cocoa": { start: 6.1, length: 10.0 },
  mittens: { start: 0.65, length: 11.0 },
  umbrella: { start: 1.05, length: 10.0 },
  "snow-globe": { start: 1.05, length: 20.16 },
  jumper: { start: 0.25, length: 18.56 },
  "fairy-lights": { start: 0.8, length: 12.0 },
  bells: { start: 0.25, length: 19.84 },
  reindeer: { start: 0.45, length: 9.6 },
  tree: { start: 0.55, length: 12.0 },
};
