import { cn } from "~/lib/utils";

/**
 * A wrapped gift box. Closed it shows paper, ribbon and bow; `open` lifts the
 * lid and shows what's inside.
 */
export function Present({
  wrap,
  emoji,
  open = false,
  opening = false,
  mystery = false,
  className,
}: {
  wrap: string;
  emoji?: string;
  open?: boolean;
  /** Play the lid-off animation on the way to `open`. */
  opening?: boolean;
  /** A box whose contents aren't known yet. */
  mystery?: boolean;
  className?: string;
}) {
  const showInside = open || opening;
  return (
    <div
      className={cn(
        "present @container relative aspect-square w-full",
        className,
      )}
    >
      {showInside ? (
        <div className="absolute inset-0 flex items-center justify-center">
          <span
            className={cn(
              "text-[48cqw] leading-none drop-shadow-sm select-none",
              opening && "animate-rise",
            )}
          >
            {emoji}
          </span>
        </div>
      ) : null}

      {!open ? (
        <div className={cn("absolute inset-0", opening && "animate-lid-off")}>
          {/* box */}
          <div
            className="absolute inset-x-[12%] top-[34%] bottom-[8%] rounded-md"
            style={{ backgroundColor: wrap }}
          >
            <div className="absolute inset-y-0 left-1/2 w-[14%] -translate-x-1/2 bg-gold" />
            {mystery ? (
              <span className="absolute inset-0 flex items-center justify-center font-display text-[28cqw] font-semibold text-white/85 select-none">
                ?
              </span>
            ) : null}
          </div>
          {/* lid */}
          <div
            className="absolute inset-x-[8%] top-[24%] h-[14%] rounded-md brightness-110"
            style={{ backgroundColor: wrap }}
          >
            <div className="absolute inset-y-0 left-1/2 w-[14%] -translate-x-1/2 bg-gold" />
          </div>
          {/* bow */}
          <svg
            viewBox="0 0 40 20"
            className="absolute top-[9%] left-1/2 w-[38%] -translate-x-1/2 text-gold"
            aria-hidden
          >
            <path
              d="M20 18C14 6 4 2 3 8s9 9 17 10zm0 0C26 6 36 2 37 8s-9 9-17 10z"
              fill="currentColor"
            />
            <circle cx="20" cy="17" r="3" fill="currentColor" />
          </svg>
        </div>
      ) : null}
    </div>
  );
}
