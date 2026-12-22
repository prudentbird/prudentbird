"use client";

import Link from "next/link";
import { useState } from "react";
import { useConvexAuth, useMutation, useQuery } from "convex/react";
import { api } from "~/convex/_generated/api";
import type { Id } from "~/convex/_generated/dataModel";
import type { StockingGift } from "~/convex/christmas";
import { getGift } from "~/convex/lib/gifts";
import { Present } from "~/components/present";
import { GiftArt } from "~/components/gift-art";
import { GoogleButton } from "~/components/google-button";
import { NoteCard } from "~/components/note-card";
import { Button } from "~/components/ui/button";
import { celebrate } from "~/lib/confetti";

export function Stocking() {
  const { isAuthenticated, isLoading } = useConvexAuth();
  const data = useQuery(api.christmas.stocking, isAuthenticated ? {} : "skip");

  if (isLoading) return null;
  if (!isAuthenticated) {
    return (
      <div className="flex flex-col items-start gap-5">
        <p className="text-lg text-ink-2">
          Sign in to see what you sent and what’s coming to you.
        </p>
        <GoogleButton callbackURL="/stocking" />
      </div>
    );
  }
  if (!data) return null;

  if (data.entries.length === 0) {
    return (
      <div className="flex flex-col items-start gap-5">
        <p className="max-w-md text-lg text-ink-2">
          Nothing here yet. Every gift you send puts one in your stocking for
          Christmas morning.
        </p>
        <Button asChild>
          <Link href="/#gifts">Choose a gift</Link>
        </Button>
      </div>
    );
  }

  const waiting = data.entries.every((e) => e.gift.state === "waiting");

  return (
    <div className="flex flex-col gap-16">
      <section className="flex flex-col gap-6">
        <p className="text-lg text-ink-2">
          {waiting
            ? data.entries.length === 1
              ? "One gift is coming your way at midnight on Christmas."
              : `${data.entries.length} gifts are coming your way at midnight on Christmas.`
            : "Merry Christmas. Tap a present to open it."}
        </p>
        <ul className="grid grid-cols-1 gap-x-5 gap-y-10 min-[480px]:grid-cols-2 lg:grid-cols-3">
          {data.entries.map((entry) => (
            <li key={entry.entryId}>
              <StockingItem entryId={entry.entryId} gift={entry.gift} />
            </li>
          ))}
        </ul>
      </section>

      <section className="flex flex-col gap-5 border-t border-line pt-10">
        <h2 className="font-display text-3xl font-semibold tracking-[-0.03em]">
          You sent
        </h2>
        <ul className="flex flex-col divide-y divide-line">
          {data.sent.map((present) => {
            const gift = getGift(present.giftId);
            if (!gift) return null;
            return (
              <li
                key={present._id}
                className={`flex gap-4 py-5 ${present.note ? "items-start" : "items-center"}`}
              >
                <div className="relative size-14 shrink-0 rounded-2xl bg-tile">
                  <div className="absolute inset-[14%]">
                    <GiftArt id={gift.id} />
                  </div>
                </div>
                <div className="min-w-0 flex-1">
                  <p className="font-medium">{gift.name}</p>
                  {present.note ? (
                    <NoteCard
                      note={present.note}
                      greeting="Dear stranger,"
                      from="A secret Santa"
                      className="mt-3 max-w-md"
                    />
                  ) : null}
                </div>
              </li>
            );
          })}
        </ul>
      </section>
    </div>
  );
}

function StockingItem({
  entryId,
  gift,
}: {
  entryId: Id<"presents">;
  gift: StockingGift;
}) {
  const open = useMutation(api.presents.open);
  const report = useMutation(api.presents.report);
  const [opening, setOpening] = useState(false);

  if (gift.state === "waiting") {
    return (
      <div className="flex flex-col gap-3">
        <div className="relative aspect-square rounded-[28px] bg-tile">
          <div className="absolute inset-[16%]">
            <Present wrap="var(--art-green)" mystery />
          </div>
        </div>
        <p className="px-1 text-ink-2">Opens on Christmas morning</p>
      </div>
    );
  }

  const item = getGift(gift.giftId);
  if (!item) return null;
  const isOpen = gift.opened || opening;
  const from = gift.fromSanta ? "Santa himself" : "A secret Santa";

  return (
    <div className="flex flex-col gap-3">
      <button
        type="button"
        disabled={isOpen}
        onClick={() => {
          setOpening(true);
          celebrate();
          void open({ entryId });
        }}
        className="press group relative aspect-square cursor-pointer rounded-[28px] bg-tile outline-none focus-visible:ring-[3px] focus-visible:ring-red/30 disabled:cursor-default"
        aria-label={isOpen ? item.name : "Open this present"}
      >
        <div className="absolute inset-[16%] transition-transform duration-300 ease-(--ease-out) group-enabled:group-hover:-rotate-3">
          <Present wrap={item.wrap} giftId={item.id} open={isOpen} />
        </div>
        {!isOpen ? (
          <span className="absolute inset-x-0 bottom-5 text-center text-sm text-ink-2">
            Tap to open
          </span>
        ) : null}
      </button>
      {isOpen ? (
        <div className="flex animate-in flex-col gap-3 px-1 duration-500 fade-in-0 slide-in-from-bottom-2">
          <p className="font-medium">{item.name}</p>
          {gift.reported ? (
            <p className="text-sm text-ink-2">
              Thanks for telling us. The note is hidden.
            </p>
          ) : (
            <NoteCard
              note={gift.note}
              greeting={gift.fromSanta ? undefined : "Dear stranger,"}
              from={from}
            />
          )}
          {gift.note && !gift.fromSanta ? (
            <button
              type="button"
              onClick={() => void report({ entryId })}
              className="cursor-pointer self-start text-sm text-ink-2 underline underline-offset-4 hover:text-ink"
            >
              Report this note
            </button>
          ) : null}
        </div>
      ) : null}
    </div>
  );
}
