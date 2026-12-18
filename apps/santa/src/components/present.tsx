import { cn } from "~/lib/utils";
import { GiftArt } from "~/components/gift-art";

const ink = {
  stroke: "var(--ink)",
  strokeWidth: 2.5,
  strokeLinejoin: "round",
  strokeLinecap: "round",
} as const;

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
          className={cn(
            "absolute inset-[16%] transition-[transform,opacity] duration-500 ease-(--ease-out) motion-reduce:transition-opacity",
            open
              ? "translate-y-[-6%] scale-100 opacity-100 delay-100"
              : "translate-y-[22%] scale-75 opacity-0",
          )}
        >
          <GiftArt id={giftId} />
        </div>
      ) : null}

      {/* box */}
      <svg
        viewBox="0 0 64 64"
        aria-hidden
        className={cn(
          "absolute inset-0 overflow-visible transition-[transform,opacity] duration-400 ease-(--ease-out)",
          open && "translate-y-[12%] scale-95 opacity-0",
        )}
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
        className={cn(
          "absolute inset-0 origin-[85%_40%] overflow-visible transition-[transform,opacity] duration-450 ease-(--ease-out)",
          open &&
            "translate-x-[14%] translate-y-[-34%] rotate-[28deg] opacity-0",
        )}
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
