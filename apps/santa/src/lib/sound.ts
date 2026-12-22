import { LOOPS } from "~/lib/sound-loops";

const STORAGE_KEY = "santa:sound";
const FADE_SECONDS = 0.35;
const BACKGROUND_VOLUME = 0.5;
const SETTLE_AFTER_SECONDS = 5;

let ctx: AudioContext | null = null;
let current: { source: AudioBufferSourceNode; gain: GainNode } | null = null;
let turn = 0;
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
    file.catch(() => files.delete(name));
    files.set(name, file);
  }
  return file;
}

export function preloadSound(name: string) {
  if (isSoundEnabled()) download(name).catch(() => {});
}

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
  document.addEventListener("visibilitychange", () => {
    void (document.hidden ? context.suspend() : context.resume());
  });
  return context;
}

export function unlockSound() {
  if (!isSoundEnabled()) return;
  try {
    ctx ??= createContext();
    if (ctx.state !== "running") void ctx.resume();
  } catch {}
}

async function play(name: string) {
  stopSound();
  if (!isSoundEnabled()) return;
  const mine = turn;
  playing = name;
  try {
    ctx ??= createContext();
    if (ctx.state !== "running") void ctx.resume();

    let buffer = buffers.get(name);
    if (!buffer) {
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
  }
}

export const playGift = (giftId: string) => void play(giftId);

export const toggleGift = (giftId: string) =>
  playing === giftId ? stopSound() : playGift(giftId);

export const playSent = () => void play("sleigh");
