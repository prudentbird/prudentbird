"use client";

import { useState } from "react";
import { GIFTS } from "~/convex/lib/gifts";
import { Present } from "~/components/present";
import { sounds } from "~/lib/sound";

/**
 * The hero's wrapped box. Tap it to peek: it opens on a random gift, which is
 * the whole idea of the swap in one gesture.
 */
export function HeroPresent() {
  const [peek, setPeek] = useState<string | null>(null);
  const [last, setLast] = useState("tree");

  const toggle = () => {
    if (peek) {
      setPeek(null);
      sounds.wrap();
      return;
    }
    const others = GIFTS.filter((g) => g.id !== last);
    const gift = others[Math.floor(Math.random() * others.length)]!;
    setLast(gift.id);
    setPeek(gift.id);
    sounds.unwrap(gift.id);
  };

  const gift = GIFTS.find((g) => g.id === peek);

  return (
    <button
      type="button"
      onClick={toggle}
      aria-label={peek ? "Wrap it back up" : "Peek inside the present"}
      className="press group relative block aspect-square w-full cursor-pointer rounded-[36px] bg-tile outline-none focus-visible:ring-[3px] focus-visible:ring-red/30"
    >
      <div className="absolute inset-[14%] transition-transform duration-300 ease-(--ease-out) will-change-transform group-hover:-rotate-2 motion-reduce:transform-none">
        <Present wrap="var(--red)" giftId={last} open={!!peek} />
      </div>
      <span
        key={gift?.id ?? "closed"}
        className="absolute inset-x-0 bottom-6 animate-in text-center text-sm text-ink-2 duration-300 fade-in-0"
      >
        {gift?.peek ?? "Tap to peek inside"}
      </span>
    </button>
  );
}
