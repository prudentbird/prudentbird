import type { SVGProps } from "react";
import { cn } from "~/lib/utils";

/*
 * Flat sticker illustrations for each gift, drawn on a 64×64 grid with one
 * ink outline weight and a small shared palette.
 */

const R = "var(--art-red)";
const G = "var(--art-gold)";
const W = "var(--art-ivory)";
const P = "var(--art-green)";
const B = "var(--art-brown)";
const T = "var(--art-tan)";
const S = "var(--art-sky)";

const ink = {
  stroke: "var(--ink)",
  strokeWidth: 2.5,
  strokeLinejoin: "round",
  strokeLinecap: "round",
} as const;

function Lollipop() {
  return (
    <>
      <defs>
        <clipPath id="lollipop-candy">
          <circle cx="32" cy="24" r="17" />
        </clipPath>
      </defs>
      <rect x="30" y="36" width="4" height="24" rx="2" fill={W} {...ink} />
      <circle cx="32" cy="24" r="17" fill={R} />
      <path
        clipPath="url(#lollipop-candy)"
        d="M32 24a3 3 0 1 1 3 3 6.5 6.5 0 1 1-6.5-6.5 10 10 0 1 1 10 10 13.5 13.5 0 1 1-13.5-13.5"
        fill="none"
        stroke={W}
        strokeWidth="3"
        strokeLinecap="round"
      />
      <circle cx="32" cy="24" r="17" fill="none" {...ink} />
      <path d="M26 42l6 3 6-3-2 6-4-2-4 2z" fill={G} {...ink} />
    </>
  );
}

function CandyCane() {
  const d = "M38 58V22a8 8 0 0 0-16 0v3";
  return (
    <>
      <path
        d={d}
        fill="none"
        stroke="var(--ink)"
        strokeWidth="13"
        strokeLinecap="round"
      />
      <path
        d={d}
        fill="none"
        stroke={W}
        strokeWidth="8"
        strokeLinecap="round"
      />
      <path
        d={d}
        fill="none"
        stroke={R}
        strokeWidth="8"
        strokeDasharray="4 5"
      />
      <path d="M33 50l10 4-4 6-6-3z" fill={P} {...ink} />
    </>
  );
}

function Gingerbread() {
  return (
    <>
      <path
        d="M32 25c-5 0-7 2-7 4l-11 2c-5 1-4 8 1 7l9-1-6 15c-2 5 4 8 7 4l7-9 7 9c3 4 9 1 7-4l-6-15 9 1c5 1 6-6 1-7l-11-2c0-2-2-4-7-4z"
        fill={B}
        {...ink}
      />
      <circle cx="32" cy="16" r="10" fill={B} {...ink} />
      <circle cx="28.5" cy="15" r="1.6" fill="var(--ink)" />
      <circle cx="35.5" cy="15" r="1.6" fill="var(--ink)" />
      <path
        d="M28 19.5q4 3 8 0"
        fill="none"
        stroke={W}
        strokeWidth="2"
        strokeLinecap="round"
      />
      <circle cx="32" cy="33" r="2.2" fill={R} />
      <circle cx="32" cy="40" r="2.2" fill={G} />
      <path
        d="M17 34l2-2 2 2 2-2M41 34l2-2 2 2 2-2"
        fill="none"
        stroke={W}
        strokeWidth="1.8"
        strokeLinecap="round"
      />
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

function Mittens() {
  return (
    <>
      <path d="M22 50V30c0-11 5-17 12-17s12 6 12 17v20z" fill={P} {...ink} />
      <path d="M22 35c-6-3-11 1-9 7l6 7 3-3" fill={P} {...ink} />
      <rect x="19" y="48" width="30" height="11" rx="3" fill={W} {...ink} />
      <path
        d="M34 24v12M28 30h12M30 26l8 8M38 26l-8 8"
        stroke={W}
        strokeWidth="2"
        strokeLinecap="round"
      />
      <path
        d="M24 53.5h20"
        stroke={R}
        strokeWidth="2.5"
        strokeDasharray="2 3"
      />
    </>
  );
}

function Umbrella() {
  return (
    <>
      <path d="M32 33v19a5 5 0 0 1-10 0" fill="none" {...ink} strokeWidth="3" />
      <path
        d="M7 33a25 23 0 0 1 50 0c-4-4-8.5-4-12.5 0-4-4-8.5-4-12.5 0-4-4-8.5-4-12.5 0-4-4-8.5-4-12.5 0z"
        fill={R}
        {...ink}
      />
      <path
        d="M32 10c-6 6-7 15-7 23M32 10c6 6 7 15 7 23"
        fill="none"
        stroke={W}
        strokeWidth="2.5"
      />
      <path d="M32 10V6" {...ink} strokeWidth="3" />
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

function Jumper() {
  return (
    <>
      <path
        d="M21 11l-13 8 4 15 7-2v26h26V32l7 2 4-15-13-8c-2 4-6 6-11 6s-9-2-11-6z"
        fill={R}
        {...ink}
      />
      <path
        d="M19 33l4-4 4 4 4-4 4 4 4-4 4 4 4-4"
        fill="none"
        stroke={W}
        strokeWidth="2.5"
        strokeLinejoin="round"
      />
      <path d="M32 41l-5 8h10z" fill={P} />
      <circle cx="32" cy="39" r="1.6" fill={G} />
      <path d="M19 54h26" stroke={W} strokeWidth="2.5" strokeDasharray="2 2" />
    </>
  );
}

function FairyLights() {
  const bulbs = [
    [11, 24, R],
    [23, 30, G],
    [35, 26, P],
    [47, 31, S],
    [57, 25, R],
  ] as const;
  return (
    <>
      <path
        d="M2 16q10 14 22 10t22 2 18-8"
        fill="none"
        {...ink}
        strokeWidth="2"
      />
      <path
        d="M2 40q12 12 24 6t20 0 18-6"
        fill="none"
        {...ink}
        strokeWidth="2"
      />
      {bulbs.map(([x, y, fill], i) => (
        <g key={i} transform={`rotate(${i % 2 ? 12 : -10} ${x} ${y})`}>
          <rect
            x={x - 2.5}
            y={y - 6}
            width="5"
            height="4"
            rx="1"
            fill="var(--ink)"
          />
          <ellipse
            cx={x}
            cy={y + 3}
            rx="4"
            ry="6"
            fill={fill}
            {...ink}
            strokeWidth="2"
          />
        </g>
      ))}
      {bulbs.map(([x, y], i) => (
        <g
          key={`b${i}`}
          transform={`rotate(${i % 2 ? -8 : 14} ${x - 3} ${y + 24})`}
        >
          <rect
            x={x - 5.5}
            y={y + 18}
            width="5"
            height="4"
            rx="1"
            fill="var(--ink)"
          />
          <ellipse
            cx={x - 3}
            cy={y + 27}
            rx="4"
            ry="6"
            fill={[G, P, R, G, S][i]}
            {...ink}
            strokeWidth="2"
          />
        </g>
      ))}
    </>
  );
}

function Bells() {
  const bell = "M0-15c-8 0-10 8-10 16l-4 6h28l-4-6c0-8-2-16-10-16z";
  return (
    <>
      <g transform="translate(23 30) rotate(-14)">
        <circle cx="0" cy="9" r="3.5" fill={B} {...ink} strokeWidth="2" />
        <path d={bell} fill={G} {...ink} />
        <path
          d="M-6-4q0-6 4-8"
          fill="none"
          stroke={W}
          strokeWidth="2"
          strokeLinecap="round"
        />
      </g>
      <g transform="translate(41 30) rotate(14)">
        <circle cx="0" cy="9" r="3.5" fill={B} {...ink} strokeWidth="2" />
        <path d={bell} fill={G} {...ink} />
        <path
          d="M-6-4q0-6 4-8"
          fill="none"
          stroke={W}
          strokeWidth="2"
          strokeLinecap="round"
        />
      </g>
      <path
        d="M32 14l-9-6v10zM32 14l9-6v10z"
        fill={R}
        {...ink}
        strokeWidth="2"
      />
      <circle cx="32" cy="14" r="3" fill={R} {...ink} strokeWidth="2" />
      <path
        d="M30 17l-4 9M34 17l4 9"
        stroke={R}
        strokeWidth="3"
        strokeLinecap="round"
      />
    </>
  );
}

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
      <circle cx="26" cy="31" r="2" fill="var(--ink)" />
      <circle cx="38" cy="31" r="2" fill="var(--ink)" />
      <circle cx="32" cy="47" r="5" fill={R} {...ink} />
      <circle cx="30.5" cy="45.5" r="1.4" fill={W} />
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

const ART: Record<string, () => React.JSX.Element> = {
  lollipop: Lollipop,
  "candy-cane": CandyCane,
  gingerbread: Gingerbread,
  "hot-cocoa": HotCocoa,
  mittens: Mittens,
  umbrella: Umbrella,
  "snow-globe": SnowGlobe,
  jumper: Jumper,
  "fairy-lights": FairyLights,
  bells: Bells,
  reindeer: Reindeer,
  tree: Tree,
};

export function GiftArt({
  id,
  className,
  ...props
}: { id: string } & SVGProps<SVGSVGElement>) {
  const Art = ART[id] ?? Tree;
  return (
    <svg
      viewBox="0 0 64 64"
      aria-hidden
      className={cn("block size-full overflow-visible", className)}
      {...props}
    >
      <Art />
    </svg>
  );
}
