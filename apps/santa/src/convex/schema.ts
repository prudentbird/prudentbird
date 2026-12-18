import { defineSchema, defineTable } from "convex/server";
import { v } from "convex/values";

export default defineSchema({
  /**
   * One gift bought by one person. Once paid it is two things at once: a gift
   * that goes out in the draw, and an entry that receives someone else's.
   */
  orders: defineTable({
    season: v.number(),
    userId: v.string(),
    giftId: v.string(),
    /** Gift price in naira: what the recipient can withdraw. */
    amount: v.number(),
    /** Service fee in naira, charged on top of `amount`. */
    fee: v.optional(v.number()),
    note: v.string(),
    /** Ours, sent to Bachs as the checkout reference. */
    reference: v.string(),
    /** Bachs's id for the checkout, which comes back on the return URL. */
    checkoutId: v.optional(v.string()),
    status: v.union(
      v.literal("pending"),
      v.literal("paid"),
      v.literal("failed"),
    ),
    createdAt: v.number(),
    paidAt: v.optional(v.number()),
    /** Set by the draw on this entry: the order whose gift it received. */
    receivedFrom: v.optional(v.id("orders")),
    /** Set by the draw when no other person could give to this entry. */
    fromSanta: v.optional(v.boolean()),
    openedAt: v.optional(v.number()),
  })
    .index("by_reference", ["reference"])
    .index("by_checkout", ["checkoutId"])
    .index("by_user_season", ["userId", "season"])
    .index("by_season_status", ["season", "status"]),

  /** Cash sent from someone's received gifts to their bank account. */
  withdrawals: defineTable({
    userId: v.string(),
    /** Naira. */
    amount: v.number(),
    reference: v.string(),
    status: v.union(
      v.literal("pending"),
      v.literal("success"),
      v.literal("failed"),
    ),
    bankCode: v.string(),
    bankName: v.string(),
    accountNumber: v.string(),
    accountName: v.string(),
    /** Bachs's payout id. */
    payoutId: v.optional(v.string()),
    createdAt: v.number(),
  })
    .index("by_user", ["userId"])
    .index("by_reference", ["reference"]),

  draws: defineTable({
    season: v.number(),
    ranAt: v.number(),
    entries: v.number(),
    fromSanta: v.number(),
  }).index("by_season", ["season"]),
});
