import type { CSSProperties } from "react";

// Fixed pseudo-random flakes so the server and client render the same snow.
let seed = 7;
function rand() {
  seed = (seed * 16807) % 2147483647;
  return seed / 2147483647;
}

const FLAKES = Array.from({ length: 36 }, () => ({
  x: `${(rand() * 100).toFixed(2)}%`,
  size: `${(2 + rand() * 4).toFixed(1)}px`,
  dur: `${(9 + rand() * 12).toFixed(1)}s`,
  delay: `${(-rand() * 20).toFixed(1)}s`,
  drift: `${Math.round(rand() * 60 - 30)}px`,
}));

export function Snow() {
  return (
    <div
      aria-hidden
      className="pointer-events-none fixed inset-0 overflow-hidden opacity-70"
    >
      {FLAKES.map((flake, i) => (
        <span
          key={i}
          className="snowflake"
          style={
            {
              "--x": flake.x,
              "--size": flake.size,
              "--dur": flake.dur,
              "--delay": flake.delay,
              "--drift": flake.drift,
            } as CSSProperties
          }
        />
      ))}
    </div>
  );
}
