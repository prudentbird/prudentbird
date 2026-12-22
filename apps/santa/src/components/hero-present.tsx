"use client";

import { useEffect, useState } from "react";
import { GIFTS } from "~/convex/lib/gifts";
import { Present } from "~/components/present";
import { playGift, preloadSound, stopSound } from "~/lib/sound";

function pickOther(than: string) {
  const others = GIFTS.filter((g) => g.id !== than);
  return others[Math.floor(Math.random() * others.length)]!.id;
}

/**
 * The hero's wrapped box. Tap it to peek: it opens on a random gift, which is
 * the whole idea of the swap in one gesture.
 */
export function HeroPresent() {
  const [open, setOpen] = useState(false);
  const [giftId, setGiftId] = useState("tree");
  // Picked one ahead, so its sound is ready by the time the box opens.
  const [nextId, setNextId] = useState<string | null>(null);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- random, so it can't be picked during server render
    setNextId(pickOther(giftId));
  }, [giftId]);

  useEffect(() => {
    if (nextId) preloadSound(nextId);
  }, [nextId]);

  useEffect(() => stopSound, []);

  const toggle = () => {
    if (open) {
      setOpen(false);
      stopSound();
      return;
    }
    const id = nextId ?? pickOther(giftId);
    setGiftId(id);
    setOpen(true);
    playGift(id);
  };

  const gift = open ? GIFTS.find((g) => g.id === giftId) : undefined;

  return (
    <button
      type="button"
      onClick={toggle}
      aria-label={open ? "Wrap it back up" : "Peek inside the present"}
      className="press group relative block aspect-square w-full cursor-pointer rounded-[36px] bg-tile outline-none focus-visible:ring-[3px] focus-visible:ring-red/30"
    >
      <div className="absolute inset-[14%] transition-transform duration-300 ease-(--ease-out) will-change-transform group-hover:-rotate-2 motion-reduce:transform-none">
        <Present wrap="var(--red)" giftId={giftId} open={open} />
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
