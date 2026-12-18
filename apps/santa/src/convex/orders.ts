import { ConvexError, v } from "convex/values";
import { internal } from "./_generated/api";
import { action, internalMutation, mutation, query } from "./_generated/server";
import { authComponent, requireUser } from "./auth";
import { getGift, NOTE_MAX, serviceFee } from "./lib/gifts";
import { createCheckout, getCheckout, toKobo } from "./lib/bachs";
import { siteOrigin } from "./lib/origins";
import { phaseAt, seasonFor } from "./lib/season";

/** Starts a Bachs checkout for one gift and returns the page to send the buyer to. */
export const checkout = action({
  args: {
    giftId: v.string(),
    note: v.string(),
    /** Where the buyer is, so they come back to the same address. */
    origin: v.optional(v.string()),
  },
  handler: async (ctx, { origin, ...args }): Promise<string> => {
    const reference = `santa_${crypto.randomUUID().replace(/-/g, "")}`;
    const order: { email: string; total: number; season: number } =
      await ctx.runMutation(internal.orders.createPending, {
        ...args,
        reference,
      });

    const returnUrl = `${process.env.CONVEX_SITE_URL}/checkout/return`;
    const to = encodeURIComponent(siteOrigin(origin));
    try {
      const session = await createCheckout({
        email: order.email,
        amount: order.total,
        reference,
        // Bachs appends ?checkout_id=… to this. It only accepts public URLs,
        // so both go through /checkout/return in http.ts, which redirects to
        // SITE_URL (localhost in dev).
        successUrl: `${returnUrl}?to=${to}`,
        cancelUrl: `${returnUrl}?to=${to}&cancel=1&gift=${encodeURIComponent(args.giftId)}`,
        metadata: { giftId: args.giftId, season: String(order.season) },
      });
      await ctx.runMutation(internal.orders.attachCheckout, {
        reference,
        checkoutId: session.checkout_id,
      });
      return session.checkout_url;
    } catch (error) {
      console.error(error);
      await ctx.runMutation(internal.orders.markFailed, { reference });
      throw new ConvexError(
        "Couldn't start the payment. Try again in a moment.",
      );
    }
  },
});

export const attachCheckout = internalMutation({
  args: { reference: v.string(), checkoutId: v.string() },
  handler: async (ctx, { reference, checkoutId }) => {
    const order = await ctx.db
      .query("orders")
      .withIndex("by_reference", (q) => q.eq("reference", reference))
      .unique();
    if (order) await ctx.db.patch(order._id, { checkoutId });
  },
});

export const createPending = internalMutation({
  args: {
    giftId: v.string(),
    note: v.string(),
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
    /** What Bachs says was paid, as its decimal naira string. */
    amount: v.string(),
    currency: v.string(),
  },
  handler: async (ctx, { reference, amount, currency }) => {
    const order = await ctx.db
      .query("orders")
      .withIndex("by_reference", (q) => q.eq("reference", reference))
      .unique();
    if (!order || order.status === "paid") return;

    // Overpaying still counts; anything short of the total doesn't.
    const expected = (order.amount + (order.fee ?? 0)) * 100;
    if (currency !== "NGN" || toKobo(amount) < expected) {
      console.error("Bachs amount mismatch", {
        reference,
        amount,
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

/** Asks Bachs about a checkout directly, for the return page. */
export const verify = action({
  args: { checkoutId: v.string() },
  handler: async (ctx, { checkoutId }): Promise<void> => {
    const session = await getCheckout(checkoutId).catch(() => null);
    if (!session?.reference?.startsWith("santa_")) return;
    if (session.payment_status !== "succeeded") return;
    await ctx.runMutation(internal.orders.markPaid, {
      reference: session.reference,
      amount: session.charge?.amount_paid ?? session.amount,
      currency: session.charge?.currency ?? session.currency,
    });
  },
});

/** The signed-in buyer's order behind a Bachs checkout. */
export const byCheckout = query({
  args: { checkoutId: v.string() },
  handler: async (ctx, { checkoutId }) => {
    const user = await authComponent.safeGetAuthUser(ctx);
    if (!user) return null;
    const order = await ctx.db
      .query("orders")
      .withIndex("by_checkout", (q) => q.eq("checkoutId", checkoutId))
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
