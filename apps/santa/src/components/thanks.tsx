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
      <div className="flex flex-col items-center gap-4 text-center">
        <p className="text-lg">We couldn&apos;t find that payment.</p>
        <Button asChild variant="outline">
          <Link href="/#shop">Back to the shop</Link>
        </Button>
      </div>
    );
  }

  if (!paid || !gift) {
    return (
      <p className="text-center text-lg text-muted-foreground">
        Checking with Paystack…
      </p>
    );
  }

  return (
    <div className="flex flex-col items-center gap-6 text-center">
      <div className="w-40">
        <Present wrap={gift.wrap} />
      </div>
      <h1 className="font-display text-4xl font-semibold tracking-tight text-balance">
        Your {gift.name.toLowerCase()} is under the tree
      </h1>
      <p className="max-w-md text-pretty text-muted-foreground">
        It goes to a stranger at midnight on Christmas, and a gift from someone
        else lands in your stocking.
      </p>
      <div className="flex flex-wrap justify-center gap-3">
        <Button asChild>
          <Link href="/stocking">See my stocking</Link>
        </Button>
        <Button asChild variant="outline">
          <Link href="/#shop">Send another</Link>
        </Button>
      </div>
    </div>
  );
}
