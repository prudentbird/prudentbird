"use client";

import { useEffect, useState } from "react";
import { useAction, useConvexAuth, useQuery } from "convex/react";
import { ConvexError } from "convex/values";
import { api } from "~/convex/_generated/api";
import {
  formatNaira,
  getGift,
  GIFTS,
  NOTE_MAX,
  serviceFee,
  type Gift,
} from "~/convex/lib/gifts";
import { authClient } from "~/lib/auth-client";
import { saveDraft, takeDraft } from "~/lib/draft";
import { GiftArt } from "~/components/gift-art";
import { GoogleButton } from "~/components/google-button";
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
              <div className="flex items-baseline justify-between gap-2 px-1">
                <span className="font-medium">{gift.name}</span>
                <span className="text-ink-2 tabular-nums">
                  {formatNaira(gift.price)}
                </span>
              </div>
            </button>
          </li>
        ))}
      </ul>

      <Sheet
        open={!!selected}
        onOpenChange={(open) => !open && setSelected(null)}
      >
        <SheetContent>
          {selected ? <SendGift key={selected.id} gift={selected} /> : null}
        </SheetContent>
      </Sheet>
    </>
  );
}

function SendGift({ gift }: { gift: Gift }) {
  const { isAuthenticated, isLoading } = useConvexAuth();
  const { data: session } = authClient.useSession();
  const status = useQuery(api.christmas.status);
  const checkout = useAction(api.orders.checkout);
  const [note, setNote] = useState("");
  const [anonymous, setAnonymous] = useState(false);
  const [paying, setPaying] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Back from Google sign-in: restore what they'd written.
  useEffect(() => {
    const draft = takeDraft();
    if (draft?.giftId !== gift.id) return;
    // eslint-disable-next-line react-hooks/set-state-in-effect -- restoring from storage
    setNote(draft.note);
    setAnonymous(draft.anonymous);
  }, [gift.id]);

  const fee = serviceFee(gift.price);
  const total = gift.price + fee;
  const shopOpen = status ? status.phase === "open" : true;
  const firstName = session?.user.name.split(/\s+/)[0];

  const pay = async () => {
    setPaying(true);
    setError(null);
    try {
      const url = await checkout({ giftId: gift.id, note, anonymous });
      window.location.assign(url);
    } catch (err) {
      setError(
        err instanceof ConvexError
          ? String(err.data)
          : "Couldn't start the payment. Try again.",
      );
      setPaying(false);
    }
  };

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
            {anonymous ? "A secret Santa" : (firstName ?? "You")}
          </p>
          <span className="text-xs text-ink-3 tabular-nums">
            {note.length}/{NOTE_MAX}
          </span>
        </div>
      </div>

      <label className="flex cursor-pointer items-center justify-between gap-4">
        <span className="text-[15px]">Hide my name</span>
        <span className="relative inline-flex">
          <input
            type="checkbox"
            checked={anonymous}
            onChange={(e) => setAnonymous(e.target.checked)}
            className="peer sr-only"
          />
          <span className="h-6 w-10 rounded-full bg-line transition-colors duration-200 peer-checked:bg-ink peer-focus-visible:ring-[3px] peer-focus-visible:ring-red/30" />
          <span className="absolute top-0.5 left-0.5 size-5 rounded-full bg-surface shadow-sm transition-transform duration-200 ease-(--ease-out) peer-checked:translate-x-4" />
        </span>
      </label>

      <dl className="flex flex-col gap-2 border-t border-line pt-5 text-[15px]">
        <div className="flex justify-between text-ink-2">
          <dt>Gift</dt>
          <dd className="tabular-nums">{formatNaira(gift.price)}</dd>
        </div>
        <div className="flex justify-between text-ink-2">
          <dt>Service fee</dt>
          <dd className="tabular-nums">{formatNaira(fee)}</dd>
        </div>
        <div className="flex justify-between font-medium">
          <dt>Total</dt>
          <dd className="tabular-nums">{formatNaira(total)}</dd>
        </div>
      </dl>

      <div className="sticky bottom-0 -mx-5 -mb-6 flex flex-col gap-2 border-t border-line bg-surface/95 px-5 pt-3 pb-[max(1rem,env(safe-area-inset-bottom))] backdrop-blur sm:-mx-6 sm:px-6">
        {!shopOpen ? (
          <p className="text-center text-ink-2">
            The shop is closed until 1 November.
          </p>
        ) : isLoading ? (
          <div className="h-13" />
        ) : isAuthenticated ? (
          <Button size="lg" onClick={pay} disabled={paying}>
            {paying ? "Opening Paystack…" : `Pay ${formatNaira(total)}`}
          </Button>
        ) : (
          <div
            onClickCapture={() =>
              saveDraft({ giftId: gift.id, note, anonymous })
            }
          >
            <GoogleButton
              callbackURL={`/?gift=${gift.id}`}
              label="Sign in with Google to pay"
              className="h-13 w-full text-base"
            />
          </div>
        )}
        {error ? <p className="text-center text-sm text-red">{error}</p> : null}
      </div>
    </div>
  );
}
