"use client";

import Link from "next/link";
import { useState } from "react";
import { useConvexAuth, useMutation, useQuery } from "convex/react";
import { api } from "~/convex/_generated/api";
import type { Id } from "~/convex/_generated/dataModel";
import type { StockingGift } from "~/convex/christmas";
import { formatNaira, getGift } from "~/convex/lib/gifts";
import { Present } from "~/components/present";
import { Avatar } from "~/components/avatar";
import { Countdown } from "~/components/countdown";
import { GoogleButton } from "~/components/google-button";
import { Button } from "~/components/ui/button";
import { celebrate } from "~/lib/confetti";

export function Stocking() {
  const { isAuthenticated, isLoading } = useConvexAuth();
  const data = useQuery(api.christmas.stocking, isAuthenticated ? {} : "skip");
  const status = useQuery(api.christmas.status);

  if (isLoading) return null;
  if (!isAuthenticated) {
    return (
      <div className="flex flex-col items-start gap-4">
        <p className="text-muted-foreground">
          Sign in to see the gifts you sent and the ones waiting for you.
        </p>
        <GoogleButton callbackURL="/stocking" />
      </div>
    );
  }
  if (!data || !status) return null;

  if (data.entries.length === 0) {
    return (
      <div className="flex flex-col items-start gap-4">
        <p className="text-lg text-muted-foreground">
          Your stocking is empty. Send a gift and one will land here on
          Christmas morning.
        </p>
        <Button asChild>
          <Link href="/#shop">Pick a gift</Link>
        </Button>
      </div>
    );
  }

  const waiting = data.entries.every((entry) => entry.gift.state === "waiting");

  return (
    <div className="flex flex-col gap-14">
      <section className="flex flex-col gap-6">
        {waiting ? (
          <div className="flex flex-col gap-3">
            <p className="text-lg">
              {data.entries.length === 1
                ? "A gift is waiting for you."
                : `${data.entries.length} gifts are waiting for you.`}{" "}
              They open on Christmas morning.
            </p>
            <Countdown to={status.drawAt} />
          </div>
        ) : (
          <p className="text-lg">Merry Christmas! Tap a gift to open it.</p>
        )}
        <ul className="grid grid-cols-2 gap-4 sm:grid-cols-3">
          {data.entries.map((entry) => (
            <li key={entry.entryId}>
              <StockingItem entryId={entry.entryId} gift={entry.gift} />
            </li>
          ))}
        </ul>
      </section>

      <section className="flex flex-col gap-4">
        <h2 className="font-display text-2xl font-semibold">You sent</h2>
        <ul className="flex flex-col divide-y rounded-xl border bg-card">
          {data.sent.map((order) => {
            const gift = getGift(order.giftId);
            if (!gift) return null;
            return (
              <li key={order._id} className="flex items-center gap-3 p-3">
                <span className="text-2xl">{gift.emoji}</span>
                <div className="min-w-0 flex-1">
                  <p className="font-medium">
                    {gift.name}{" "}
                    <span className="font-normal text-muted-foreground tabular-nums">
                      · {formatNaira(gift.price)}
                    </span>
                  </p>
                  {order.note ? (
                    <p className="truncate text-sm text-muted-foreground">
                      “{order.note}”
                    </p>
                  ) : null}
                </div>
                {order.anonymous ? (
                  <span className="text-xs text-muted-foreground">
                    Anonymous
                  </span>
                ) : null}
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
  entryId: Id<"orders">;
  gift: StockingGift;
}) {
  const open = useMutation(api.orders.open);
  const [opening, setOpening] = useState(false);

  if (gift.state === "waiting") {
    return (
      <div className="rounded-xl border border-dashed bg-card/60 p-4">
        <Present wrap="var(--pine)" mystery />
      </div>
    );
  }

  const item = getGift(gift.giftId);
  if (!item) return null;

  if (!gift.opened && !opening) {
    return (
      <button
        type="button"
        onClick={() => {
          setOpening(true);
          celebrate();
          void open({ orderId: entryId });
        }}
        className="hover-wobble flex w-full cursor-pointer flex-col items-center gap-2 rounded-xl border bg-card p-4 outline-none hover:border-primary/50 focus-visible:ring-2 focus-visible:ring-ring"
      >
        <Present wrap={item.wrap} />
        <span className="text-sm font-medium">Open me</span>
      </button>
    );
  }

  return (
    <div className="flex flex-col items-center gap-2 rounded-xl border bg-card p-4 text-center">
      <Present
        wrap={item.wrap}
        emoji={item.emoji}
        open={gift.opened && !opening}
        opening={opening}
      />
      <p className="font-medium">{item.name}</p>
      {gift.note ? <p className="text-sm text-pretty">“{gift.note}”</p> : null}
      <p className="flex items-center gap-1.5 text-xs text-muted-foreground">
        {gift.fromSanta ? (
          "From Santa himself"
        ) : gift.from ? (
          <>
            <Avatar name={gift.from.name} image={gift.from.image} size={16} />
            From {gift.from.name}
          </>
        ) : (
          "From a secret Santa"
        )}
      </p>
    </div>
  );
}
