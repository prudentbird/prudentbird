import { v } from "convex/values";
import { internalMutation, query } from "./_generated/server";
import { authComponent } from "./auth";
import { draw } from "./lib/draw";
import { emailKey } from "./lib/email";
import { SANTA_GIFT_ID } from "./lib/gifts";
import { drawAt, seasonFor } from "./lib/season";

const SANTA_NOTE =
  "Ho ho ho! I couldn't find you a match this year, so this one's from me. Merry Christmas!";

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

    const presents = await ctx.db
      .query("presents")
      .withIndex("by_season", (q) => q.eq("season", season))
      .collect();

    const { pairs, fromSanta } = draw(
      presents.map((p) => ({ id: p._id, userId: p.userId })),
    );
    const byId = new Map(presents.map((p) => [p._id as string, p]));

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
      entries: presents.length,
      fromSanta: fromSanta.length,
    };
    await ctx.db.insert("draws", result);
    return result;
  },
});

export const status = query({
  args: { season: v.number() },
  handler: async (ctx, { season }) => {
    const drawn = await ctx.db
      .query("draws")
      .withIndex("by_season", (q) => q.eq("season", season))
      .unique();
    return { drawn: !!drawn };
  },
});

export type StockingGift =
  | { state: "waiting" }
  | {
      state: "ready";
      opened: boolean;
      giftId: string;
      note: string;
      reported: boolean;
      fromSanta: boolean;
    };

export const stocking = query({
  args: { season: v.number() },
  handler: async (ctx, { season }) => {
    const user = await authComponent.safeGetAuthUser(ctx);
    if (!user) return null;

    const presents = await ctx.db
      .query("presents")
      .withIndex("by_user_season", (q) =>
        q.eq("userId", user._id).eq("season", season),
      )
      .order("desc")
      .collect();

    const entries = await Promise.all(
      presents.map(async (entry) => {
        let gift: StockingGift = { state: "waiting" };
        if (entry.fromSanta) {
          gift = {
            state: "ready",
            opened: !!entry.openedAt,
            giftId: SANTA_GIFT_ID,
            note: SANTA_NOTE,
            reported: false,
            fromSanta: true,
          };
        } else if (entry.receivedFrom) {
          const received = await ctx.db.get(entry.receivedFrom);
          if (received) {
            gift = {
              state: "ready",
              opened: !!entry.openedAt,
              giftId: received.giftId,
              note: entry.reportedAt ? "" : received.note,
              reported: !!entry.reportedAt,
              fromSanta: false,
            };
          }
        }
        return { entryId: entry._id, gift };
      }),
    );

    const sent = await Promise.all(
      presents.map(async (p) => {
        const recipient = await ctx.db
          .query("presents")
          .withIndex("by_received_from", (q) => q.eq("receivedFrom", p._id))
          .unique();
        return {
          _id: p._id,
          giftId: p.giftId,
          note: p.note,
          sentAt: p.sentAt,
          delivered: !!recipient,
          openedAt: recipient?.openedAt ?? null,
        };
      }),
    );

    const personal = await ctx.db
      .query("personalGifts")
      .withIndex("by_email", (q) => q.eq("emailKey", emailKey(user.email)))
      .unique();

    const personalSent = await ctx.db
      .query("personalGifts")
      .withIndex("by_sender", (q) => q.eq("senderKey", emailKey(user.email)))
      .order("desc")
      .collect();

    return {
      sent,
      entries,
      personalSent: personalSent.map((gift) => ({
        _id: gift._id,
        name: gift.name,
        giftId: gift.giftId,
        note: gift.note,
        from: gift.from,
        sentAt: gift._creationTime,
        openedAt: gift.openedAt ?? null,
      })),
      personal: personal && {
        _id: personal._id,
        name: personal.name,
        giftId: personal.giftId,
        note: personal.note,
        from: personal.from,
        opened: !!personal.openedAt,
      },
    };
  },
});
