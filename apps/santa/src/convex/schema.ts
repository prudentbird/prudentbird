import { defineSchema, defineTable } from "convex/server";
import { v } from "convex/values";

export default defineSchema({
  /**
   * One gift sent by one person. It is two things at once: a gift that goes
   * out in the draw, and an entry that receives someone else's.
   */
  presents: defineTable({
    season: v.number(),
    userId: v.string(),
    giftId: v.string(),
    note: v.string(),
    sentAt: v.number(),
    /** Set by the draw on this entry: the present it received. */
    receivedFrom: v.optional(v.id("presents")),
    /** Set by the draw when no other person could give to this entry. */
    fromSanta: v.optional(v.boolean()),
    openedAt: v.optional(v.number()),
    /** Set when this entry's owner reports the note they received. */
    reportedAt: v.optional(v.number()),
  })
    .index("by_user_season", ["userId", "season"])
    .index("by_season", ["season"])
    .index("by_received_from", ["receivedFrom"]),

  /** Messages from the feedback form, read in the dashboard. */
  feedback: defineTable({
    userId: v.string(),
    email: v.string(),
    message: v.string(),
  }).index("by_user", ["userId"]),

  draws: defineTable({
    season: v.number(),
    ranAt: v.number(),
    entries: v.number(),
    fromSanta: v.number(),
  }).index("by_season", ["season"]),
});
