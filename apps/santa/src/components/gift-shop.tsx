"use client";

import { useState } from "react";
import { useAction, useConvexAuth, useQuery } from "convex/react";
import { ConvexError } from "convex/values";
import { api } from "~/convex/_generated/api";
import { formatNaira, GIFTS, NOTE_MAX, type Gift } from "~/convex/lib/gifts";
import { Present } from "~/components/present";
import { GoogleButton } from "~/components/google-button";
import { Button } from "~/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogTitle,
} from "~/components/ui/dialog";

export function GiftShop({ initialGiftId }: { initialGiftId?: string }) {
  const status = useQuery(api.christmas.status);
  const shopOpen = status?.phase === "open";
  const [selected, setSelected] = useState<Gift | null>(
    () => GIFTS.find((gift) => gift.id === initialGiftId) ?? null,
  );

  return (
    <>
      <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
        {GIFTS.map((gift) => (
          <li key={gift.id}>
            <button
              type="button"
              disabled={!shopOpen}
              onClick={() => setSelected(gift)}
              className="hover-wobble group flex w-full cursor-pointer flex-col items-center gap-2 rounded-xl border bg-card p-4 text-center transition-colors outline-none hover:border-primary/50 focus-visible:ring-2 focus-visible:ring-ring disabled:cursor-default disabled:hover:border-border"
            >
              <div className="w-3/4">
                <Present wrap={gift.wrap} emoji={gift.emoji} open />
              </div>
              <span className="font-medium">{gift.name}</span>
              <span className="text-sm text-muted-foreground tabular-nums">
                {formatNaira(gift.price)}
              </span>
            </button>
          </li>
        ))}
      </ul>

      <Dialog
        open={shopOpen && !!selected}
        onOpenChange={(open) => (!open ? setSelected(null) : null)}
      >
        <DialogContent>
          {selected ? <SendGift gift={selected} /> : null}
        </DialogContent>
      </Dialog>
    </>
  );
}

function SendGift({ gift }: { gift: Gift }) {
  const { isAuthenticated, isLoading } = useConvexAuth();
  const checkout = useAction(api.orders.checkout);
  const [note, setNote] = useState("");
  const [anonymous, setAnonymous] = useState(false);
  const [paying, setPaying] = useState(false);
  const [error, setError] = useState<string | null>(null);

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
          : "Something went wrong. Try again.",
      );
      setPaying(false);
    }
  };

  return (
    <div className="flex flex-col gap-5">
      <div className="flex items-center gap-4">
        <div className="w-20 shrink-0">
          <Present wrap={gift.wrap} emoji={gift.emoji} open />
        </div>
        <div className="flex flex-col gap-1">
          <DialogTitle className="font-display text-2xl font-semibold">
            {gift.name}
          </DialogTitle>
          <DialogDescription className="text-muted-foreground">
            {gift.blurb}
          </DialogDescription>
        </div>
      </div>

      <label className="flex flex-col gap-2 text-sm">
        <span className="font-medium">A note for whoever gets it</span>
        <textarea
          value={note}
          onChange={(event) => setNote(event.target.value.slice(0, NOTE_MAX))}
          rows={3}
          placeholder="Merry Christmas, stranger!"
          className="resize-none rounded-md border border-input bg-background px-3 py-2 outline-none focus-visible:ring-2 focus-visible:ring-ring"
        />
        <span className="self-end text-xs text-muted-foreground tabular-nums">
          {note.length}/{NOTE_MAX}
        </span>
      </label>

      <label className="flex cursor-pointer items-center gap-2 text-sm">
        <input
          type="checkbox"
          checked={anonymous}
          onChange={(event) => setAnonymous(event.target.checked)}
          className="size-4 accent-primary"
        />
        Send it anonymously
      </label>

      {isLoading ? null : isAuthenticated ? (
        <Button size="lg" onClick={pay} disabled={paying}>
          {paying
            ? "Taking you to Paystack…"
            : `Pay ${formatNaira(gift.price)}`}
        </Button>
      ) : (
        <GoogleButton
          callbackURL={`/?gift=${gift.id}`}
          label="Sign in with Google to send"
          className="w-full"
        />
      )}
      {error ? <p className="text-sm text-destructive">{error}</p> : null}
    </div>
  );
}
