import { defineSchema, defineTable } from "convex/server";
import { v } from "convex/values";

export default defineSchema({
  presents: defineTable({
    season: v.number(),
    userId: v.string(),
    giftId: v.string(),
    note: v.string(),
    sentAt: v.number(),
    receivedFrom: v.optional(v.id("presents")),
    fromSanta: v.optional(v.boolean()),
    openedAt: v.optional(v.number()),
    reportedAt: v.optional(v.number()),
  })
    .index("by_user_season", ["userId", "season"])
    .index("by_season", ["season"])
    .index("by_received_from", ["receivedFrom"]),

  personalGifts: defineTable({
    emailKey: v.string(),
    name: v.string(),
    giftId: v.string(),
    note: v.string(),
    from: v.string(),
    senderKey: v.optional(v.string()),
    openedAt: v.optional(v.number()),
  })
    .index("by_email", ["emailKey"])
    .index("by_sender", ["senderKey"]),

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
