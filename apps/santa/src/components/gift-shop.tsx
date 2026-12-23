"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useConvexAuth, useMutation } from "convex/react";
import { ConvexError } from "convex/values";
import { api } from "~/convex/_generated/api";
import { getGift, GIFTS, type Gift } from "~/convex/lib/gifts";
import { useSeason } from "~/hooks/use-season";
import { celebrate } from "~/lib/confetti";
import {
  playGift,
  playSent,
  preloadSound,
  stopSound,
  unlockSound,
} from "~/lib/sound";
import { clearDraft, readDraft, saveDraft } from "~/lib/draft";
import { GiftArt } from "~/components/gift-art";
import { GoogleButton } from "~/components/google-button";
import { NoteField } from "~/components/note-field";
import { isBlankNote } from "~/convex/lib/note";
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

  const lastGiftId = useRef(initialGiftId);

  useEffect(() => stopSound, []);

  const close = () => {
    setSelected(null);
    stopSound();
  };

  return (
    <>
      <ul className="grid grid-cols-2 gap-x-3 gap-y-8 sm:grid-cols-3 lg:grid-cols-4 lg:gap-x-5">
        {GIFTS.map((gift) => (
          <li key={gift.id}>
            <button
              type="button"
              id={`gift-${gift.id}`}
              onPointerEnter={() => preloadSound(gift.id)}
              onClick={() => {
                lastGiftId.current = gift.id;
                setSelected(gift);
                playGift(gift.id);
              }}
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

      <Sheet open={!!selected} onOpenChange={(open) => !open && close()}>
        <SheetContent
          onCloseAutoFocus={(event) => {
            event.preventDefault();
            document.getElementById(`gift-${lastGiftId.current}`)?.focus();
          }}
        >
          {selected ? (
            <SendGift key={selected.id} gift={selected} onClose={close} />
          ) : null}
        </SheetContent>
      </Sheet>
    </>
  );
}

function SendGift({ gift, onClose }: { gift: Gift; onClose: () => void }) {
  const { isAuthenticated, isLoading } = useConvexAuth();
  const { phase } = useSeason();
  const send = useMutation(api.presents.send);
  const [note, setNote] = useState(() => readDraft(gift.id)?.note ?? "");
  const [sending, setSending] = useState(false);
  const [sent, setSent] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(clearDraft, []);

  const onScreen = useRef(false);
  useEffect(() => {
    onScreen.current = true;
    return () => {
      onScreen.current = false;
    };
  }, []);

  const isOpen = !phase || phase === "open";

  const submit = async () => {
    unlockSound();
    setSending(true);
    setError(null);
    try {
      await send({ giftId: gift.id, note });
      if (!onScreen.current) return;
      setSent(true);
      celebrate();
      playSent();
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

      <NoteField value={note} onChange={setNote} readOnly={sending} />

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
          <Button
            size="lg"
            onClick={submit}
            disabled={sending || isBlankNote(note)}
          >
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
