/*
 * Sound effects, synthesised in the browser so there is nothing to download.
 * Each one copies a real object: paper, a box lid, and then the gift itself.
 * They only ever play in answer to a tap.
 */

const STORAGE_KEY = "santa:sound";
const VOLUME = 1.7;

type Bus = { ctx: AudioContext; out: GainNode; noise: AudioBuffer };

let bus: Bus | null = null;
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
  // Cut off anything still ringing; turning it on answers with a jingle.
  if (bus) bus.out.gain.value = next ? VOLUME : 0;
  if (next) play((b) => jingle(b, 0));
  listeners.forEach((listener) => listener());
}

function createBus(): Bus | null {
  if (typeof AudioContext === "undefined") return null;
  const ctx = new AudioContext({ latencyHint: "interactive" });
  const limiter = ctx.createDynamicsCompressor();
  limiter.threshold.value = -18;
  limiter.ratio.value = 4;
  limiter.attack.value = 0.003;
  limiter.connect(ctx.destination);
  const out = ctx.createGain();
  out.gain.value = VOLUME;
  out.connect(limiter);

  const noise = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
  const data = noise.getChannelData(0);
  for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
  return { ctx, out, noise };
}

function play(sound: (b: Bus) => void) {
  if (!isSoundEnabled()) return;
  try {
    bus ??= createBus();
    if (!bus) return;
    if (bus.ctx.state !== "running") void bus.ctx.resume().catch(() => {});
    sound(bus);
  } catch {
    // Sound is a nicety; never let it get in the way of the tap.
  }
}

/** `at` is seconds from now, `decay` how long it takes to fade. */
type Shape = {
  at: number;
  freq: number;
  to?: number;
  decay: number;
  gain: number;
};

function envelope(b: Bus, node: AudioNode, s: Shape, attack: number) {
  const start = b.ctx.currentTime + s.at;
  const end = start + attack + s.decay;
  const g = b.ctx.createGain();
  g.gain.setValueAtTime(0, start);
  g.gain.linearRampToValueAtTime(s.gain, start + attack);
  g.gain.exponentialRampToValueAtTime(1e-4, end);
  node.connect(g).connect(b.out);
  return { start, end, g };
}

function tone(b: Bus, s: Shape & { type?: OscillatorType; attack?: number }) {
  const osc = b.ctx.createOscillator();
  const { start, end, g } = envelope(b, osc, s, s.attack ?? 0.002);
  osc.type = s.type ?? "sine";
  osc.frequency.setValueAtTime(s.freq, start);
  if (s.to) osc.frequency.exponentialRampToValueAtTime(s.to, end);
  osc.onended = () => g.disconnect();
  osc.start(start);
  osc.stop(end + 0.02);
}

function hiss(b: Bus, s: Shape & { q?: number; attack?: number }) {
  const src = b.ctx.createBufferSource();
  const filter = b.ctx.createBiquadFilter();
  const { start, end, g } = envelope(b, filter, s, s.attack ?? 0.001);
  src.buffer = b.noise;
  src.loop = true;
  filter.type = "bandpass";
  filter.Q.value = s.q ?? 1;
  filter.frequency.setValueAtTime(s.freq, start);
  if (s.to) filter.frequency.exponentialRampToValueAtTime(s.to, end);
  src.connect(filter);
  src.onended = () => g.disconnect();
  src.start(start, Math.random() * 0.8);
  src.stop(end + 0.02);
}

const between = (min: number, max: number) => min + Math.random() * (max - min);

/** Wrapping paper: a scatter of tiny dry crackles. */
function crinkle(b: Bus, at: number, length: number, count: number) {
  for (let i = 0; i < count; i++) {
    hiss(b, {
      at: at + (i / count) * length + between(0, length / count),
      freq: between(2600, 7200),
      q: between(0.8, 2.5),
      decay: between(0.006, 0.028),
      gain: between(0.05, 0.16),
    });
  }
}

/** A struck piece of glass, china or small metal. */
function ting(b: Bus, at: number, freq: number, decay: number, gain: number) {
  tone(b, { at, freq, decay, gain });
  tone(b, { at, freq: freq * 2.76, decay: decay * 0.5, gain: gain * 0.35 });
  tone(b, { at, freq: freq * 5.4, decay: decay * 0.2, gain: gain * 0.15 });
}

/** One shake of sleigh bells: many small bells, not quite together. */
function jingle(b: Bus, at: number, level = 1) {
  for (let i = 0; i < 7; i++) {
    tone(b, {
      at: at + between(0, 0.035),
      freq: between(3400, 6800),
      decay: between(0.09, 0.24),
      gain: 0.02 * level,
    });
  }
  hiss(b, { at, freq: 7600, q: 1.4, decay: 0.05, gain: 0.05 * level });
}

function click(b: Bus, at: number, freq: number, gain: number) {
  hiss(b, { at, freq: freq * 2, q: 1.2, decay: 0.006, gain });
  tone(b, {
    at,
    freq,
    to: freq * 0.7,
    type: "triangle",
    decay: 0.02,
    gain: gain * 0.6,
  });
}

/** What each gift sounds like as it comes out of the box. */
const GIFT_SOUNDS: Record<string, (b: Bus, at: number) => void> = {
  // Popped out of a mouth.
  lollipop(b, at) {
    tone(b, { at, freq: 520, to: 1500, decay: 0.07, gain: 0.16 });
    hiss(b, { at: at + 0.05, freq: 3200, decay: 0.012, gain: 0.12 });
  },
  // Snapped in two.
  "candy-cane"(b, at) {
    click(b, at, 2600, 0.2);
    click(b, at + 0.035, 1900, 0.12);
    click(b, at + 0.13, 3100, 0.05);
  },
  // Little feet, running off.
  gingerbread(b, at) {
    for (let i = 0; i < 7; i++) {
      click(b, at + i * 0.062, i % 2 ? 1250 : 1050, 0.13 * (1 - i * 0.12));
    }
  },
  // A spoon stirring a mug.
  "hot-cocoa"(b, at) {
    ting(b, at, 1850, 0.22, 0.07);
    ting(b, at + 0.13, 2080, 0.2, 0.05);
    ting(b, at + 0.26, 1850, 0.34, 0.06);
  },
  // Two woolly pats.
  mittens(b, at) {
    for (const t of [0, 0.15]) {
      hiss(b, { at: at + t, freq: 1100, q: 0.7, decay: 0.06, gain: 0.3 });
    }
  },
  // The catch, then the canopy filling.
  umbrella(b, at) {
    click(b, at, 2200, 0.1);
    hiss(b, {
      at: at + 0.05,
      freq: 700,
      to: 2800,
      q: 0.8,
      attack: 0.04,
      decay: 0.13,
      gain: 0.32,
    });
  },
  // Glass, and snow settling.
  "snow-globe"(b, at) {
    ting(b, at, 2350, 0.5, 0.06);
    [3520, 4186, 3136, 4699, 3729].forEach((freq, i) =>
      tone(b, { at: at + 0.09 + i * 0.075, freq, decay: 0.22, gain: 0.018 }),
    );
  },
  // Knitting needles.
  jumper(b, at) {
    [0, 0.09, 0.2, 0.29].forEach((t, i) =>
      click(b, at + t, i % 2 ? 2700 : 2300, 0.11),
    );
  },
  // Switched on, then twinkling along the string.
  "fairy-lights"(b, at) {
    click(b, at, 2000, 0.12);
    [2349, 2794, 3520, 4186, 4699].forEach((freq, i) =>
      tone(b, { at: at + 0.07 + i * 0.055, freq, decay: 0.2, gain: 0.032 }),
    );
  },
  // Two bells on one ribbon.
  bells(b, at) {
    ting(b, at, 1568, 0.7, 0.07);
    ting(b, at + 0.15, 2093, 0.8, 0.07);
    ting(b, at + 0.3, 1568, 0.9, 0.05);
  },
  // Hooves, with the harness ringing.
  reindeer(b, at) {
    [0, 0.11, 0.27, 0.38].forEach((t, i) => {
      tone(b, {
        at: at + t,
        freq: i % 2 ? 760 : 940,
        to: i % 2 ? 560 : 680,
        type: "triangle",
        decay: 0.045,
        gain: 0.14,
      });
      hiss(b, { at: at + t, freq: 2100, q: 2, decay: 0.008, gain: 0.08 });
    });
    jingle(b, at + 0.02, 0.6);
    jingle(b, at + 0.29, 0.5);
  },
  // Branches springing out, then the star.
  tree(b, at) {
    for (let i = 0; i < 12; i++) {
      hiss(b, {
        at: at + i * 0.018,
        freq: between(3000, 6000),
        q: 0.7,
        decay: 0.04,
        gain: 0.06,
      });
    }
    ting(b, at + 0.24, 2637, 0.6, 0.05);
  },
};

export const sounds = {
  /** Paper, lid, then the gift, timed to the opening animation. */
  unwrap(giftId: string) {
    play((b) => {
      crinkle(b, 0, 0.16, 14);
      tone(b, {
        at: 0.1,
        freq: 420,
        to: 900,
        type: "triangle",
        decay: 0.05,
        gain: 0.12,
      });
      GIFT_SOUNDS[giftId]?.(b, 0.26);
    });
  },

  /** The lid going back on. */
  wrap() {
    play((b) => {
      crinkle(b, 0, 0.14, 7);
      click(b, 0.24, 1100, 0.14);
      click(b, 0.29, 1500, 0.06);
    });
  },

  /** Wrapped up and away on the sleigh. */
  send() {
    play((b) => {
      crinkle(b, 0, 0.26, 18);
      hiss(b, {
        at: 0.2,
        freq: 900,
        to: 5200,
        q: 0.8,
        attack: 0.12,
        decay: 0.22,
        gain: 0.1,
      });
      [0.3, 0.46, 0.62].forEach((at, i) => jingle(b, at, 1 - i * 0.25));
    });
  },
};
