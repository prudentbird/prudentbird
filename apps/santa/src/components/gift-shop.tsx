"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useConvexAuth, useMutation, useQuery } from "convex/react";
import { ConvexError } from "convex/values";
import { api } from "~/convex/_generated/api";
import { getGift, GIFTS, type Gift } from "~/convex/lib/gifts";
import { NOTE_MAX } from "~/convex/lib/note";
import { celebrate } from "~/lib/confetti";
import { saveDraft, takeDraft } from "~/lib/draft";
import { GiftArt } from "~/components/gift-art";
import { GoogleButton } from "~/components/google-button";
import { Present } from "~/components/present";
import { Button } from "~/components/ui/button";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetTitle,
} from "~/components/ui/sheet";

export function GiftShop({ initialGiftId }: { initialGiftId?: string }) {
  const [selected, setSelected] = useState<Gift | null>(
    () => getGift(initialGiftId ?? "") ?? null,
  );

  return (
    <>
      <ul className="grid grid-cols-2 gap-x-3 gap-y-8 sm:grid-cols-3 lg:grid-cols-4 lg:gap-x-5">
        {GIFTS.map((gift) => (
          <li key={gift.id}>
            <button
              type="button"
              onClick={() => setSelected(gift)}
              className="press group flex w-full cursor-pointer flex-col gap-3 text-left outline-none"
            >
              <div className="relative aspect-square w-full rounded-[28px] bg-tile transition-colors duration-200 group-hover:bg-[#e2e6de] group-focus-visible:ring-[3px] group-focus-visible:ring-red/30">
                <div className="absolute inset-[20%] transition-transform duration-300 ease-(--ease-out) group-hover:-translate-y-1 group-hover:-rotate-3 motion-reduce:transform-none">
                  <GiftArt id={gift.id} />
                </div>
              </div>
              <span className="px-1 font-medium">{gift.name}</span>
            </button>
          </li>
        ))}
      </ul>

      <Sheet
        open={!!selected}
        onOpenChange={(open) => !open && setSelected(null)}
      >
        <SheetContent>
          {selected ? (
            <SendGift
              key={selected.id}
              gift={selected}
              onClose={() => setSelected(null)}
            />
          ) : null}
        </SheetContent>
      </Sheet>
    </>
  );
}

function SendGift({ gift, onClose }: { gift: Gift; onClose: () => void }) {
  const { isAuthenticated, isLoading } = useConvexAuth();
  const status = useQuery(api.christmas.status);
  const send = useMutation(api.presents.send);
  const [note, setNote] = useState("");
  const [sending, setSending] = useState(false);
  const [sent, setSent] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Back from Google sign-in: restore what they'd written.
  useEffect(() => {
    const draft = takeDraft();
    if (draft?.giftId !== gift.id) return;
    // eslint-disable-next-line react-hooks/set-state-in-effect -- restoring from storage
    setNote(draft.note);
  }, [gift.id]);

  const isOpen = status ? status.phase === "open" : true;

  const submit = async () => {
    setSending(true);
    setError(null);
    try {
      await send({ giftId: gift.id, note });
      setSent(true);
      celebrate();
    } catch (err) {
      setError(
        err instanceof ConvexError
          ? String(err.data)
          : "Couldn’t send it. Try again.",
      );
      setSending(false);
    }
  };

  if (sent) {
    return (
      <div className="flex flex-col gap-6 p-5 pb-6 sm:p-6">
        <div className="relative aspect-square w-full shrink-0 rounded-[22px] bg-tile">
          <div className="absolute inset-[16%] animate-in duration-500 fade-in-0 zoom-in-95">
            <Present wrap={gift.wrap} />
          </div>
        </div>
        <div role="status" className="flex flex-col gap-1.5">
          <SheetTitle className="font-display text-[28px] leading-tight font-semibold tracking-[-0.02em]">
            Your {gift.name.toLowerCase()} is wrapped
          </SheetTitle>
          <SheetDescription className="text-ink-2">
            At midnight on Christmas it goes to a stranger, and a gift lands in
            your stocking. Come back then to open it.
          </SheetDescription>
        </div>
        <div className="flex flex-col gap-2">
          <Button size="lg" asChild>
            <Link href="/stocking">See my stocking</Link>
          </Button>
          <Button size="lg" variant="secondary" onClick={onClose}>
            Send another
          </Button>
        </div>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-6 p-5 pb-6 sm:p-6">
      <div className="relative aspect-[16/10] w-full shrink-0 rounded-[22px] bg-tile sm:aspect-[4/3]">
        <div className="absolute inset-y-[14%] left-1/2 aspect-square -translate-x-1/2 animate-in duration-300 fade-in-0 zoom-in-90">
          <GiftArt id={gift.id} />
        </div>
      </div>

      <div className="flex flex-col gap-1.5">
        <SheetTitle className="font-display text-[28px] leading-tight font-semibold tracking-[-0.02em]">
          {gift.name}
        </SheetTitle>
        <SheetDescription className="text-ink-2">{gift.blurb}</SheetDescription>
      </div>

      <div className="rounded-2xl border border-line bg-paper px-5 pt-4 pb-3 shadow-[0_1px_0_#0000000a]">
        <p className="font-hand text-[1.35rem] text-[var(--ink-hand)]">
          Dear stranger,
        </p>
        <textarea
          value={note}
          onChange={(e) => setNote(e.target.value.slice(0, NOTE_MAX))}
          rows={3}
          aria-label="Your note"
          placeholder="Merry Christmas! Hope this makes you smile."
          className="ruled w-full resize-none bg-transparent font-hand text-[1.35rem] text-[var(--ink-hand)] outline-none placeholder:text-[var(--ink-hand)]/35"
        />
        <div className="flex items-baseline justify-between">
          <p className="font-hand text-[1.35rem] text-[var(--ink-hand)]">
            A secret Santa
          </p>
          <span className="text-xs text-ink-3 tabular-nums">
            {note.length}/{NOTE_MAX}
          </span>
        </div>
      </div>

      <p className="-mt-3 text-sm text-ink-2">
        Every gift is anonymous. The stranger only sees your note.
      </p>

      <div className="sticky bottom-0 -mx-5 -mb-6 flex flex-col gap-2 border-t border-line bg-surface/95 px-5 pt-3 pb-[max(1rem,env(safe-area-inset-bottom))] backdrop-blur sm:-mx-6 sm:px-6">
        {!isOpen ? (
          <p className="text-center text-ink-2">
            The swap is closed until 1 November.
          </p>
        ) : isLoading ? (
          <div className="h-13" />
        ) : isAuthenticated ? (
          <Button size="lg" onClick={submit} disabled={sending}>
            {sending ? "Wrapping…" : "Send to a stranger"}
          </Button>
        ) : (
          <div onClickCapture={() => saveDraft({ giftId: gift.id, note })}>
            <GoogleButton
              callbackURL={`/?gift=${gift.id}`}
              label="Sign in with Google to send"
              className="h-13 w-full text-base"
            />
          </div>
        )}
        {error ? (
          <p role="alert" className="text-center text-sm text-red">
            {error}
          </p>
        ) : null}
      </div>
    </div>
  );
}
