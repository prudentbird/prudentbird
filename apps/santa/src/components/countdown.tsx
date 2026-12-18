"use client";

import { useNow } from "~/hooks/use-now";
import { useMounted } from "~/hooks/use-mounted";

function parts(ms: number) {
  const total = Math.max(0, Math.floor(ms / 1000));
  return {
    days: Math.floor(total / 86400),
    hours: Math.floor((total % 86400) / 3600),
    minutes: Math.floor((total % 3600) / 60),
    seconds: total % 60,
  };
}

export function Countdown({ to }: { to: number }) {
  const now = useNow(1000);
  const mounted = useMounted();
  const { days, hours, minutes, seconds } = parts(to - now);
  const units = [
    [days, "days"],
    [hours, "hrs"],
    [minutes, "min"],
    [seconds, "sec"],
  ] as const;

  return (
    <div className="flex gap-3" aria-label="Time until the Christmas draw">
      {units.map(([value, label]) => (
        <div key={label} className="flex w-14 flex-col items-center">
          <span className="font-display text-3xl font-semibold tabular-nums">
            {mounted ? String(value).padStart(2, "0") : "--"}
          </span>
          <span className="text-xs text-muted-foreground">{label}</span>
        </div>
      ))}
    </div>
  );
}
