import { ConvexError, v } from "convex/values";
import { mutation } from "./_generated/server";
import { requireUser } from "./auth";
import { FEEDBACK_MAX, FEEDBACK_PER_DAY } from "./lib/feedback";

const DAY_MS = 24 * 60 * 60 * 1000;

/** Saves a message for the owner, who reads them in the Convex dashboard. */
export const send = mutation({
  args: { message: v.string() },
  handler: async (ctx, args) => {
    const user = await requireUser(ctx);
    const message = args.message.trim();
    if (!message) throw new ConvexError("Write something first.");
    if (message.length > FEEDBACK_MAX) {
      throw new ConvexError(`Keep it under ${FEEDBACK_MAX} characters.`);
    }

    const recent = await ctx.db
      .query("feedback")
      .withIndex("by_user", (q) =>
        q.eq("userId", user._id).gt("_creationTime", Date.now() - DAY_MS),
      )
      .take(FEEDBACK_PER_DAY);
    if (recent.length >= FEEDBACK_PER_DAY) {
      throw new ConvexError("That’s plenty for today. Try again tomorrow.");
    }

    await ctx.db.insert("feedback", {
      userId: user._id,
      email: user.email,
      message,
    });
  },
});
