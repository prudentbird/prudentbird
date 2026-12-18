import { ConvexError, v } from "convex/values";
import { internal } from "./_generated/api";
import { action, internalMutation, mutation, query } from "./_generated/server";
import { authComponent, requireUser } from "./auth";
import { getGift, NOTE_MAX, serviceFee } from "./lib/gifts";
import { initializeTransaction, verifyTransaction } from "./lib/paystack";
import { phaseAt, seasonFor } from "./lib/season";

/** Starts a Paystack checkout for one gift and returns the page to send the buyer to. */
export const checkout = action({
  args: {
    giftId: v.string(),
    note: v.string(),
    anonymous: v.boolean(),
  },
  handler: async (ctx, args): Promise<string> => {
    const reference = `santa_${crypto.randomUUID().replace(/-/g, "")}`;
    const order: { email: string; total: number; season: number } =
      await ctx.runMutation(internal.orders.createPending, {
        ...args,
        reference,
      });

    try {
      const { authorization_url } = await initializeTransaction({
        email: order.email,
        amountKobo: order.total * 100,
        reference,
        callbackUrl: `${process.env.SITE_URL}/thanks`,
        metadata: { giftId: args.giftId, season: String(order.season) },
      });
      return authorization_url;
    } catch (error) {
      console.error(error);
      await ctx.runMutation(internal.orders.markFailed, { reference });
      throw new ConvexError("Couldn't reach Paystack. Try again in a moment.");
    }
  },
});

export const createPending = internalMutation({
  args: {
    giftId: v.string(),
    note: v.string(),
    anonymous: v.boolean(),
    reference: v.string(),
  },
  handler: async (ctx, args) => {
    const user = await requireUser(ctx);
    const gift = getGift(args.giftId);
    if (!gift) throw new ConvexError("That gift isn't in the shop.");

    const now = Date.now();
    const season = seasonFor(now);
    if (phaseAt(season, now) !== "open") {
      throw new ConvexError("The shop is closed until next Christmas.");
    }

    const note = args.note.trim();
    if (note.length > NOTE_MAX) {
      throw new ConvexError(`Keep the note under ${NOTE_MAX} characters.`);
    }

    await ctx.db.insert("orders", {
      season,
      userId: user._id,
      giftId: gift.id,
      amount: gift.price,
      fee: serviceFee(gift.price),
      note,
      anonymous: args.anonymous,
      senderName: user.name,
      senderImage: user.image ?? undefined,
      reference: args.reference,
      status: "pending",
      createdAt: now,
    });

    return {
      email: user.email,
      total: gift.price + serviceFee(gift.price),
      season,
    };
  },
});

export const markFailed = internalMutation({
  args: { reference: v.string() },
  handler: async (ctx, { reference }) => {
    const order = await ctx.db
      .query("orders")
      .withIndex("by_reference", (q) => q.eq("reference", reference))
      .unique();
    if (order?.status === "pending") {
      await ctx.db.patch(order._id, { status: "failed" });
    }
  },
});

/** Records a successful charge. Safe to call more than once per reference. */
export const markPaid = internalMutation({
  args: {
    reference: v.string(),
    amountKobo: v.number(),
    currency: v.string(),
  },
  handler: async (ctx, { reference, amountKobo, currency }) => {
    const order = await ctx.db
      .query("orders")
      .withIndex("by_reference", (q) => q.eq("reference", reference))
      .unique();
    if (!order || order.status === "paid") return;

    const expected = (order.amount + (order.fee ?? 0)) * 100;
    if (currency !== "NGN" || amountKobo !== expected) {
      console.error("Paystack amount mismatch", {
        reference,
        amountKobo,
        currency,
        expected,
      });
      return;
    }

    // Paid after the draw already ran: Santa covers this entry himself.
    const drawn = await ctx.db
      .query("draws")
      .withIndex("by_season", (q) => q.eq("season", order.season))
      .unique();

    await ctx.db.patch(order._id, {
      status: "paid",
      paidAt: Date.now(),
      ...(drawn ? { fromSanta: true } : {}),
    });
  },
});

/** Checks a reference with Paystack directly, for the return page. */
export const verify = action({
  args: { reference: v.string() },
  handler: async (ctx, { reference }): Promise<void> => {
    if (!reference.startsWith("santa_")) return;
    const tx = await verifyTransaction(reference).catch(() => null);
    if (tx?.status !== "success") return;
    await ctx.runMutation(internal.orders.markPaid, {
      reference,
      amountKobo: tx.amount,
      currency: tx.currency,
    });
  },
});

/** The signed-in buyer's order behind a Paystack reference. */
export const byReference = query({
  args: { reference: v.string() },
  handler: async (ctx, { reference }) => {
    const user = await authComponent.safeGetAuthUser(ctx);
    if (!user) return null;
    const order = await ctx.db
      .query("orders")
      .withIndex("by_reference", (q) => q.eq("reference", reference))
      .unique();
    if (!order || order.userId !== user._id) return null;
    return { status: order.status, giftId: order.giftId, note: order.note };
  },
});

/** Unwraps a gift in the signed-in person's stocking. */
export const open = mutation({
  args: { orderId: v.id("orders") },
  handler: async (ctx, { orderId }) => {
    const user = await requireUser(ctx);
    const order = await ctx.db.get(orderId);
    if (!order || order.userId !== user._id) {
      throw new ConvexError("That isn't in your stocking.");
    }
    if (!order.receivedFrom && !order.fromSanta) {
      throw new ConvexError("Not until Christmas morning.");
    }
    if (!order.openedAt) await ctx.db.patch(orderId, { openedAt: Date.now() });
  },
});
