"use client";

import { useSyncExternalStore } from "react";
import { Volume2Icon, VolumeXIcon } from "lucide-react";
import { isSoundEnabled, setSoundEnabled, subscribeSound } from "~/lib/sound";

export function SoundToggle() {
  const on = useSyncExternalStore(subscribeSound, isSoundEnabled, () => true);
  const Icon = on ? Volume2Icon : VolumeXIcon;

  return (
    <button
      type="button"
      onClick={() => setSoundEnabled(!on)}
      aria-label="Sound"
      aria-pressed={on}
      className="flex size-9 cursor-pointer items-center justify-center rounded-full text-ink-2 transition-colors hover:bg-ink/5 hover:text-ink"
    >
      <Icon className="size-[18px]" />
    </button>
  );
}
