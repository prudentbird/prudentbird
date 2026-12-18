"use client";

import Link from "next/link";
import { useEffect, useRef } from "react";
import { useAction, useConvexAuth, useQuery } from "convex/react";
import { api } from "~/convex/_generated/api";
import { getGift } from "~/convex/lib/gifts";
import { Present } from "~/components/present";
import { Button } from "~/components/ui/button";
import { celebrate } from "~/lib/confetti";

export function Thanks({ reference }: { reference: string }) {
  const { isAuthenticated } = useConvexAuth();
  const verify = useAction(api.orders.verify);
  const order = useQuery(
    api.orders.byReference,
    isAuthenticated ? { reference } : "skip",
  );
  const celebrated = useRef(false);

  // The webhook usually wins, but ask Paystack directly in case it hasn't.
  useEffect(() => {
    if (reference) void verify({ reference });
  }, [reference, verify]);

  const paid = order?.status === "paid";
  useEffect(() => {
    if (paid && !celebrated.current) {
      celebrated.current = true;
      celebrate();
    }
  }, [paid]);

  const gift = order ? getGift(order.giftId) : undefined;

  if (order === null || order?.status === "failed") {
    return (
      <div className="flex flex-col items-center gap-5 text-center">
        <p className="text-lg text-ink-2">
          That payment didn’t go through, so nothing was charged.
        </p>
        <Button asChild>
          <Link href="/#gifts">Back to the gifts</Link>
        </Button>
      </div>
    );
  }

  if (!paid || !gift) {
    return (
      <p className="text-center text-lg text-ink-2">
        Confirming your payment with Paystack…
      </p>
    );
  }

  return (
    <div className="flex flex-col items-center gap-10 text-center">
      <div className="relative aspect-square w-full max-w-[320px] rounded-[36px] bg-tile">
        <div className="absolute inset-[16%] animate-in duration-500 fade-in-0 zoom-in-95">
          <Present wrap={gift.wrap} />
        </div>
      </div>
      <div className="flex flex-col items-center gap-4">
        <h1 className="font-display text-[clamp(2.4rem,6vw,3.75rem)] leading-[1] font-semibold tracking-[-0.035em] text-balance">
          Your {gift.name.toLowerCase()} is wrapped
        </h1>
        <p className="max-w-md text-lg text-pretty text-ink-2">
          At midnight on Christmas it goes to a stranger, and a stranger’s gift
          lands in your stocking.
        </p>
      </div>
      <div className="flex flex-wrap justify-center gap-3">
        <Button size="lg" asChild>
          <Link href="/stocking">See my stocking</Link>
        </Button>
        <Button size="lg" variant="secondary" asChild>
          <Link href="/#gifts">Send another</Link>
        </Button>
      </div>
    </div>
  );
}
