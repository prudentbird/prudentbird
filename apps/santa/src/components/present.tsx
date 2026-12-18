import { cn } from "~/lib/utils";
import { GiftArt } from "~/components/gift-art";

const ink = {
  stroke: "var(--ink)",
  strokeWidth: 2.5,
  strokeLinejoin: "round",
  strokeLinecap: "round",
} as const;

// Opening is staged: the lid lifts first, the gift springs up out of the
// still-solid box, then the box drops away beneath it. Closing runs the reverse, quicker, so it never lags a
// tap. Each layer is its own composited layer, so the SVGs are rasterised
// once and only moved, never redrawn mid-animation.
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
  // Steps in front of the box once it has cleared the rim.
  open: `transform 640ms ${SPRING} 110ms, opacity 120ms ease 110ms, z-index 0s linear 320ms`,
  close: `transform 240ms ${OUT}, opacity 150ms ease, z-index 0s`,
};

/**
 * A wrapped present in the same sticker style as the gifts. With `open` the
 * lid tips off and the gift rises out. Transitions, not keyframes, so a quick
 * second tap reverses smoothly from wherever it is.
 */
export function Present({
  wrap,
  ribbon = "var(--art-gold)",
  giftId,
  open = false,
  mystery = false,
  className,
}: {
  wrap: string;
  ribbon?: string;
  giftId?: string;
  open?: boolean;
  /** Contents unknown: a question mark on the box. */
  mystery?: boolean;
  className?: string;
}) {
  return (
    <div className={cn("relative aspect-square w-full", className)}>
      {giftId ? (
        <div
          className="absolute inset-[16%] motion-reduce:[transition:opacity_150ms_ease]!"
          style={{
            ...motion(open, GIFT.open, GIFT.close),
            transform: open
              ? "translateY(-6%) scale(1)"
              : "translateY(20%) scale(0.72)",
            opacity: open ? 1 : 0,
            zIndex: open ? 2 : 0,
          }}
        >
          <GiftArt id={giftId} />
        </div>
      ) : null}

      {/* box */}
      <svg
        viewBox="0 0 64 64"
        aria-hidden
        className="absolute inset-0 overflow-visible motion-reduce:[transition:opacity_150ms_ease]!"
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
          fill={ribbon}
          {...ink}
          strokeWidth="2"
        />
        {mystery ? (
          <>
            <circle
              cx="32"
              cy="45"
              r="7.5"
              fill="var(--art-ivory)"
              {...ink}
              strokeWidth="2"
            />
            <text
              x="32"
              y="49.2"
              textAnchor="middle"
              fontFamily="var(--font-gochi)"
              fontSize="12"
              fill="var(--ink)"
            >
              ?
            </text>
          </>
        ) : null}
      </svg>

      {/* lid and bow */}
      <svg
        viewBox="0 0 64 64"
        aria-hidden
        className="absolute inset-0 overflow-visible motion-reduce:[transition:opacity_150ms_ease]!"
        style={{
          ...motion(open, LID.open, LID.close),
          transformOrigin: "80% 42%",
          transform: open ? "translate(12%, -30%) rotate(22deg)" : "none",
          opacity: open ? 0 : 1,
          zIndex: 3,
        }}
      >
        <path d="M32 24c-5-10-15-12-15-6s9 6 15 6z" fill={ribbon} {...ink} />
        <path d="M32 24c5-10 15-12 15-6s-9 6-15 6z" fill={ribbon} {...ink} />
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
          fill={ribbon}
          {...ink}
          strokeWidth="2"
        />
        <circle
          cx="32"
          cy="23.5"
          r="3"
          fill={ribbon}
          {...ink}
          strokeWidth="2"
        />
      </svg>
    </div>
  );
}
