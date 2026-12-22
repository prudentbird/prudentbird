/*
 * One rule for sound on this site: you hear a gift when you see it. Every gift
 * has its own scene, the same one wherever it turns up. It loops for as long as
 * the gift is out, settling into the background after a few seconds, and fades
 * when the gift is put away. Buttons and closing things stay silent. The only
 * other sound is the sleigh leaving once a gift has really been sent.
 *
 * Recordings live in public/sounds, named by gift id (see CREDITS.md there).
 */

import { LOOPS } from "~/lib/sound-loops";

const STORAGE_KEY = "santa:sound";
const FADE_SECONDS = 0.35;
/** A loop starts at full volume, then drops to this after a few seconds. */
const BACKGROUND_VOLUME = 0.5;
const SETTLE_AFTER_SECONDS = 5;

let ctx: AudioContext | null = null;
let current: { source: AudioBufferSourceNode; gain: GainNode } | null = null;
/** Goes up with every play or stop, so a slow download can't barge in late. */
let turn = 0;
/** The sound that's playing or about to. */
let playing: string | null = null;

const files = new Map<string, Promise<ArrayBuffer>>();
const buffers = new Map<string, AudioBuffer>();

let enabled: boolean | null = null;
const listeners = new Set<() => void>();

export function isSoundEnabled(): boolean {
  if (enabled === null) {
    try {
      enabled = localStorage.getItem(STORAGE_KEY) !== "off";
    } catch {
      enabled = true;
    }
  }
  return enabled;
}

export function subscribeSound(listener: () => void) {
  listeners.add(listener);
  return () => void listeners.delete(listener);
}

export function setSoundEnabled(next: boolean) {
  enabled = next;
  try {
    localStorage.setItem(STORAGE_KEY, next ? "on" : "off");
  } catch {}
  if (!next) stopSound();
  listeners.forEach((listener) => listener());
}

function download(name: string): Promise<ArrayBuffer> {
  let file = files.get(name);
  if (!file) {
    file = fetch(`/sounds/${name}.mp3`).then((res) => {
      if (!res.ok) throw new Error(`No sound for ${name}`);
      return res.arrayBuffer();
    });
    // Let a failed download be tried again next time.
    file.catch(() => files.delete(name));
    files.set(name, file);
  }
  return file;
}

/** Fetches a gift's sound ahead of time, so it starts with the animation. */
export function preloadSound(name: string) {
  if (isSoundEnabled()) download(name).catch(() => {});
}

/** Fades out whatever is playing. */
export function stopSound() {
  turn++;
  playing = null;
  if (!ctx || !current) return;
  const { source, gain } = current;
  current = null;
  gain.gain.cancelScheduledValues(ctx.currentTime);
  gain.gain.setTargetAtTime(0, ctx.currentTime, FADE_SECONDS / 4);
  source.stop(ctx.currentTime + FADE_SECONDS);
}

function createContext() {
  const context = new AudioContext();
  // Don't keep looping in a tab nobody is looking at.
  document.addEventListener("visibilitychange", () => {
    void (document.hidden ? context.suspend() : context.resume());
  });
  return context;
}

async function play(name: string) {
  stopSound();
  if (!isSoundEnabled()) return;
  const mine = turn;
  playing = name;
  try {
    // Has to happen inside the tap, before anything is awaited.
    ctx ??= createContext();
    if (ctx.state !== "running") void ctx.resume();

    let buffer = buffers.get(name);
    if (!buffer) {
      // Decoding empties the buffer it's given, so hand it a copy.
      buffer = await ctx.decodeAudioData((await download(name)).slice(0));
      buffers.set(name, buffer);
    }
    if (mine !== turn) return;

    const source = ctx.createBufferSource();
    const gain = ctx.createGain();
    source.buffer = buffer;
    source.connect(gain).connect(ctx.destination);
    const loop = LOOPS[name];
    if (loop) {
      source.loop = true;
      source.loopStart = loop.start;
      source.loopEnd = loop.start + loop.length;
      gain.gain.setTargetAtTime(
        BACKGROUND_VOLUME,
        ctx.currentTime + loop.start + SETTLE_AFTER_SECONDS,
        1.5,
      );
    }
    source.onended = () => {
      gain.disconnect();
      if (current?.source === source) {
        current = null;
        playing = null;
      }
    };
    source.start();
    current = { source, gain };
  } catch {
    if (mine === turn) playing = null;
    // Sound is a nicety; never let it get in the way of the tap.
  }
}

/** The gift's scene. Call it from the tap that brings the gift into view. */
export const playGift = (giftId: string) => void play(giftId);

/** For a gift that stays out: tap to stop its scene, tap again to hear it. */
export const toggleGift = (giftId: string) =>
  playing === giftId ? stopSound() : playGift(giftId);

/** The sleigh pulling away: this gift is on its way. */
export const playSent = () => void play("sleigh");
