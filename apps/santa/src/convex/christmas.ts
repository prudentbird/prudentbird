import { v } from "convex/values";
import { internalMutation, query } from "./_generated/server";
import { authComponent } from "./auth";
import { draw } from "./lib/draw";
import { getGift, SANTA_GIFT_ID } from "./lib/gifts";
import { drawAt, phaseAt, seasonFor } from "./lib/season";

const SANTA_NOTE =
  "Ho ho ho! I couldn't find you a match this year, so this one's from me. Merry Christmas!";

/**
 * Matches every paid gift this season with someone else's entry. Runs from
 * the cron at Christmas midnight; `force` runs it early, from the dashboard.
 */
export const run = internalMutation({
  args: { season: v.optional(v.number()), force: v.optional(v.boolean()) },
  handler: async (ctx, args) => {
    const now = Date.now();
    const season = args.season ?? seasonFor(now);
    if (now < drawAt(season) && !args.force) {
      throw new Error(
        `Season ${season} draws at ${new Date(drawAt(season)).toISOString()}`,
      );
    }

    const existing = await ctx.db
      .query("draws")
      .withIndex("by_season", (q) => q.eq("season", season))
      .unique();
    if (existing) return existing;

    const paid = await ctx.db
      .query("orders")
      .withIndex("by_season_status", (q) =>
        q.eq("season", season).eq("status", "paid"),
      )
      .collect();

    const { pairs, fromSanta } = draw(
      paid.map((order) => ({ id: order._id, userId: order.userId })),
    );
    const byId = new Map(paid.map((order) => [order._id as string, order]));

    for (const [giverId, entryId] of pairs) {
      const giver = byId.get(giverId)!;
      await ctx.db.patch(byId.get(entryId)!._id, { receivedFrom: giver._id });
    }
    for (const entryId of fromSanta) {
      await ctx.db.patch(byId.get(entryId)!._id, { fromSanta: true });
    }

    const result = {
      season,
      ranAt: now,
      entries: paid.length,
      fromSanta: fromSanta.length,
    };
    await ctx.db.insert("draws", result);
    return result;
  },
});

/** Public season state: when the draw is and how full the tree is. */
export const status = query({
  args: {},
  handler: async (ctx) => {
    const now = Date.now();
    const season = seasonFor(now);
    const drawn = await ctx.db
      .query("draws")
      .withIndex("by_season", (q) => q.eq("season", season))
      .unique();
    const paid = await ctx.db
      .query("orders")
      .withIndex("by_season_status", (q) =>
        q.eq("season", season).eq("status", "paid"),
      )
      .collect();
    return {
      season,
      drawAt: drawAt(season),
      phase: drawn ? ("drawn" as const) : phaseAt(season, now),
      underTree: paid.length,
    };
  },
});

export type StockingGift =
  | { state: "waiting" }
  | {
      state: "ready";
      opened: boolean;
      giftId: string;
      /** Naira, withdrawable. */
      value: number;
      note: string;
      from: { name: string; image?: string } | null;
      fromSanta: boolean;
    };

/** What the signed-in person sent this season and what's in their stocking. */
export const stocking = query({
  args: {},
  handler: async (ctx) => {
    const user = await authComponent.safeGetAuthUser(ctx);
    if (!user) return null;
    const season = seasonFor(Date.now());

    const orders = await ctx.db
      .query("orders")
      .withIndex("by_user_season", (q) =>
        q.eq("userId", user._id).eq("season", season),
      )
      .order("desc")
      .collect();
    const paid = orders.filter((order) => order.status === "paid");

    const entries = await Promise.all(
      paid.map(async (entry) => {
        let gift: StockingGift = { state: "waiting" };
        if (entry.fromSanta) {
          gift = {
            state: "ready",
            opened: !!entry.openedAt,
            giftId: SANTA_GIFT_ID,
            value: getGift(SANTA_GIFT_ID)!.price,
            note: SANTA_NOTE,
            from: null,
            fromSanta: true,
          };
        } else if (entry.receivedFrom) {
          const giver = await ctx.db.get(entry.receivedFrom);
          if (giver) {
            gift = {
              state: "ready",
              opened: !!entry.openedAt,
              giftId: giver.giftId,
              value: giver.amount,
              note: giver.note,
              from: giver.anonymous
                ? null
                : { name: giver.senderName, image: giver.senderImage },
              fromSanta: false,
            };
          }
        }
        return { entryId: entry._id, gift };
      }),
    );

    return {
      sent: paid.map((order) => ({
        _id: order._id,
        giftId: order.giftId,
        note: order.note,
        anonymous: order.anonymous,
        paidAt: order.paidAt ?? order.createdAt,
      })),
      entries,
    };
  },
});
