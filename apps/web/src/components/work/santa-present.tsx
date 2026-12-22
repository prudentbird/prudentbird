const R = "var(--santa-red)";
const G = "var(--santa-gold)";
const W = "#fbf6ea";
const P = "var(--santa-green)";
const B = "var(--santa-brown)";
const T = "#e0b384";
const S = "var(--santa-blue)";
const INK = "var(--santa-ink)";

const ink = {
  stroke: INK,
  strokeWidth: 2.5,
  strokeLinejoin: "round",
  strokeLinecap: "round",
} as const;

function Reindeer() {
  return (
    <>
      <path
        d="M22 22c-4-5-4-11-2-16M20 12l-6-2M21 17l-7 1M42 22c4-5 4-11 2-16M44 12l6-2M43 17l7 1"
        fill="none"
        stroke={B}
        strokeWidth="5"
        strokeLinecap="round"
      />
      <path
        d="M22 22c-4-5-4-11-2-16M20 12l-6-2M21 17l-7 1M42 22c4-5 4-11 2-16M44 12l6-2M43 17l7 1"
        fill="none"
        {...ink}
        strokeWidth="1.5"
        opacity="0.5"
      />
      <ellipse
        cx="15"
        cy="27"
        rx="6"
        ry="3.5"
        fill={B}
        {...ink}
        transform="rotate(-25 15 27)"
      />
      <ellipse
        cx="49"
        cy="27"
        rx="6"
        ry="3.5"
        fill={B}
        {...ink}
        transform="rotate(25 49 27)"
      />
      <path
        d="M20 28c0-6 5-9 12-9s12 3 12 9c0 7-3 12-5 18-1 5-4 8-7 8s-6-3-7-8c-2-6-5-11-5-18z"
        fill={B}
        {...ink}
      />
      <ellipse cx="32" cy="48" rx="7" ry="5" fill={T} />
      <circle cx="26" cy="31" r="2" fill="#17211c" />
      <circle cx="38" cy="31" r="2" fill="#17211c" />
      <circle cx="32" cy="47" r="5" fill={R} {...ink} />
      <circle cx="30.5" cy="45.5" r="1.4" fill={W} />
    </>
  );
}

function HotCocoa() {
  return (
    <>
      <path
        d="M24 6q-3 4 0 8t0 8M32 4q-3 4 0 8t0 8M40 6q-3 4 0 8t0 8"
        fill="none"
        {...ink}
        className="stroke-foreground"
        strokeWidth="2"
        opacity="0.6"
      />
      <path
        d="M45 31h3a7 7 0 0 1 0 14h-3"
        fill="none"
        stroke={R}
        strokeWidth="5"
      />
      <path d="M45 31h3a7 7 0 0 1 0 14h-3" fill="none" {...ink} />
      <path
        d="M13 26h33v26a6 6 0 0 1-6 6H19a6 6 0 0 1-6-6z"
        fill={R}
        {...ink}
      />
      <ellipse cx="29.5" cy="26" rx="16.5" ry="4" fill={B} {...ink} />
      <rect
        x="20"
        y="21"
        width="7"
        height="6"
        rx="1.5"
        fill={W}
        {...ink}
        strokeWidth="2"
      />
      <rect
        x="30"
        y="20"
        width="7"
        height="6"
        rx="1.5"
        fill={W}
        {...ink}
        strokeWidth="2"
        transform="rotate(12 33 23)"
      />
      <path d="M18 40h23" stroke={W} strokeWidth="3" strokeDasharray="3 3" />
    </>
  );
}

function Tree() {
  return (
    <>
      <rect x="28" y="50" width="8" height="9" rx="1" fill={B} {...ink} />
      <path d="M32 12L12 52h40z" fill={P} {...ink} />
      <path d="M32 12L18 36h28z" fill={P} {...ink} />
      <path
        d="M20 44q12 5 24-4"
        fill="none"
        stroke={G}
        strokeWidth="2.5"
        strokeLinecap="round"
      />
      <path
        d="M24 31q8 4 15-3"
        fill="none"
        stroke={G}
        strokeWidth="2.5"
        strokeLinecap="round"
      />
      <circle cx="26" cy="40" r="2.6" fill={R} {...ink} strokeWidth="1.8" />
      <circle cx="39" cy="46" r="2.6" fill={W} {...ink} strokeWidth="1.8" />
      <circle cx="35" cy="34" r="2.4" fill={R} {...ink} strokeWidth="1.8" />
      <circle cx="30" cy="25" r="2.2" fill={W} {...ink} strokeWidth="1.8" />
      <path
        d="M32 3l2.4 4.8 5.3.8-3.8 3.7.9 5.3-4.8-2.5-4.8 2.5.9-5.3-3.8-3.7 5.3-.8z"
        fill={G}
        {...ink}
        strokeWidth="2"
      />
    </>
  );
}

function SnowGlobe() {
  return (
    <>
      <circle cx="32" cy="29" r="20" fill={S} {...ink} />
      <path
        d="M32 17l-8 14h4l-5 8h18l-5-8h4z"
        fill={P}
        {...ink}
        strokeWidth="2"
      />
      <circle cx="21" cy="21" r="1.6" fill={W} />
      <circle cx="42" cy="18" r="1.6" fill={W} />
      <circle cx="44" cy="32" r="1.6" fill={W} />
      <circle cx="19" cy="34" r="1.6" fill={W} />
      <circle cx="38" cy="25" r="1.2" fill={W} />
      <path
        d="M22 18a14 14 0 0 1 8-5"
        fill="none"
        stroke={W}
        strokeWidth="2.5"
        strokeLinecap="round"
      />
      <path d="M16 47h32l4 11H12z" fill={B} {...ink} />
      <path d="M20 52h24" stroke={G} strokeWidth="2.5" />
    </>
  );
}

const GIFTS = {
  reindeer: Reindeer,
  cocoa: HotCocoa,
  tree: Tree,
  globe: SnowGlobe,
};

const OUT = "cubic-bezier(0.22, 1, 0.36, 1)";
const SPRING = "cubic-bezier(0.34, 1.4, 0.64, 1)";

function motion(open: boolean, opening: string, closing: string) {
  return {
    transition: open ? opening : closing,
    willChange: "transform, opacity",
  };
}

const LID = {
  open: `transform 520ms ${OUT}, opacity 180ms linear 300ms`,
  close: `transform 380ms ${OUT} 90ms, opacity 140ms linear 90ms`,
};
const BOX = {
  open: `transform 420ms ${OUT} 280ms, opacity 200ms ease 340ms`,
  close: `transform 340ms ${OUT} 40ms, opacity 180ms ease 40ms`,
};
const GIFT = {
  open: `transform 640ms ${SPRING} 110ms, opacity 120ms ease 110ms, z-index 0s linear 320ms`,
  close: `transform 240ms ${OUT}, opacity 150ms ease, z-index 0s`,
};

export function SantaPresent({
  wrap,
  gift,
  open,
}: {
  wrap: string;
  gift: keyof typeof GIFTS;
  open: boolean;
}) {
  const Art = GIFTS[gift];
  return (
    <div className="relative aspect-square w-full">
      <div
        className="absolute inset-[16%]"
        style={{
          ...motion(open, GIFT.open, GIFT.close),
          transform: open
            ? "translateY(-6%) scale(1)"
            : "translateY(20%) scale(0.72)",
          opacity: open ? 1 : 0,
          zIndex: open ? 2 : 0,
        }}
      >
        <svg viewBox="0 0 64 64" className="block size-full overflow-visible">
          <Art />
        </svg>
      </div>

      <svg
        viewBox="0 0 64 64"
        className="absolute inset-0 overflow-visible"
        style={{
          ...motion(open, BOX.open, BOX.close),
          transform: open ? "translateY(22%) scale(0.92)" : "none",
          opacity: open ? 0 : 1,
          zIndex: 1,
        }}
      >
        <rect
          x="13"
          y="30"
          width="38"
          height="28"
          rx="3"
          fill={wrap}
          {...ink}
        />
        <path d="M13 36h38" stroke="#0002" strokeWidth="3" />
        <rect
          x="28.5"
          y="30"
          width="7"
          height="28"
          fill={G}
          {...ink}
          strokeWidth="2"
        />
      </svg>

      <svg
        viewBox="0 0 64 64"
        className="absolute inset-0 overflow-visible"
        style={{
          ...motion(open, LID.open, LID.close),
          transformOrigin: "80% 42%",
          transform: open ? "translate(12%, -30%) rotate(22deg)" : "none",
          opacity: open ? 0 : 1,
          zIndex: 3,
        }}
      >
        <path d="M32 24c-5-10-15-12-15-6s9 6 15 6z" fill={G} {...ink} />
        <path d="M32 24c5-10 15-12 15-6s-9 6-15 6z" fill={G} {...ink} />
        <rect
          x="10"
          y="23"
          width="44"
          height="9"
          rx="2.5"
          fill={wrap}
          {...ink}
        />
        <rect
          x="28"
          y="23"
          width="8"
          height="9"
          fill={G}
          {...ink}
          strokeWidth="2"
        />
        <circle cx="32" cy="23.5" r="3" fill={G} {...ink} strokeWidth="2" />
      </svg>
    </div>
  );
}
