import type { Doc } from "../_generated/dataModel";
import type { QueryCtx } from "../_generated/server";
import { getGift, SANTA_GIFT_ID } from "./gifts";

/** Naira a person's entry received in the draw, or 0 before the draw. */
export async function receivedValue(
  ctx: QueryCtx,
  entry: Doc<"orders">,
): Promise<number> {
  if (entry.fromSanta) return getGift(SANTA_GIFT_ID)!.price;
  if (!entry.receivedFrom) return 0;
  const giver = await ctx.db.get(entry.receivedFrom);
  return giver?.amount ?? 0;
}

/** Everything received across all seasons, minus withdrawals not given back. */
export async function balanceFor(ctx: QueryCtx, userId: string) {
  const orders = await ctx.db
    .query("orders")
    .withIndex("by_user_season", (q) => q.eq("userId", userId))
    .collect();
  let received = 0;
  for (const order of orders) {
    if (order.status === "paid") received += await receivedValue(ctx, order);
  }

  const withdrawals = await ctx.db
    .query("withdrawals")
    .withIndex("by_user", (q) => q.eq("userId", userId))
    .collect();
  const out = withdrawals
    .filter((w) => w.status === "pending" || w.status === "success")
    .reduce((sum, w) => sum + w.amount, 0);

  return { received, balance: received - out, withdrawals };
}
