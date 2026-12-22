import { ConvexError, v } from "convex/values";
import type { Id } from "./_generated/dataModel";
import { mutation, type MutationCtx } from "./_generated/server";
import { requireUser } from "./auth";
import { getGift, MAX_PER_PERSON } from "./lib/gifts";
import { noteProblem } from "./lib/note";
import { phaseAt, seasonFor } from "./lib/season";

/** Whether gifts can still be sent or changed, up to the draw. */
async function isOpen(ctx: MutationCtx, season: number, now: number) {
  // The draw can be run early, so check for it as well as the date.
  const drawn = await ctx.db
    .query("draws")
    .withIndex("by_season", (q) => q.eq("season", season))
    .unique();
  return !drawn && phaseAt(season, now) === "open";
}

function checkNote(raw: string): string {
  const note = raw.trim();
  const problem = noteProblem(note);
  if (problem) throw new ConvexError(problem);
  return note;
}

/** Puts a gift under the tree for this season's draw. */
export const send = mutation({
  args: { giftId: v.string(), note: v.string() },
  handler: async (ctx, args) => {
    const user = await requireUser(ctx);
    const gift = getGift(args.giftId);
    if (!gift) throw new ConvexError("That gift isn't on the list.");

    const now = Date.now();
    const season = seasonFor(now);
    if (!(await isOpen(ctx, season, now))) {
      throw new ConvexError("The swap is closed until next Christmas.");
    }

    const note = checkNote(args.note);

    const sent = await ctx.db
      .query("presents")
      .withIndex("by_user_season", (q) =>
        q.eq("userId", user._id).eq("season", season),
      )
      .collect();
    if (sent.length >= MAX_PER_PERSON) {
      throw new ConvexError(
        `You've sent all ${MAX_PER_PERSON} of your gifts this year.`,
      );
    }

    await ctx.db.insert("presents", {
      season,
      userId: user._id,
      giftId: gift.id,
      note,
      sentAt: now,
    });
  },
});

/** Rewrites the note on a gift that hasn't gone out yet. */
export const editNote = mutation({
  args: { presentId: v.id("presents"), note: v.string() },
  handler: async (ctx, args) => {
    const user = await requireUser(ctx);
    const present = await ctx.db.get(args.presentId);
    if (!present || present.userId !== user._id) {
      throw new ConvexError("That isn't one of your gifts.");
    }
    if (!(await isOpen(ctx, present.season, Date.now()))) {
      throw new ConvexError("It's already on its way, so the note is final.");
    }
    await ctx.db.patch(present._id, { note: checkNote(args.note) });
  },
});

/** The signed-in person's own entry, once the draw has filled it. */
async function requireReceived(ctx: MutationCtx, entryId: Id<"presents">) {
  const user = await requireUser(ctx);
  const entry = await ctx.db.get(entryId);
  if (!entry || entry.userId !== user._id) {
    throw new ConvexError("That isn't in your stocking.");
  }
  if (!entry.receivedFrom && !entry.fromSanta) {
    throw new ConvexError("Not until Christmas morning.");
  }
  return entry;
}

/** Unwraps a gift in the signed-in person's stocking. */
export const open = mutation({
  args: { entryId: v.id("presents") },
  handler: async (ctx, { entryId }) => {
    const entry = await requireReceived(ctx, entryId);
    if (!entry.openedAt) await ctx.db.patch(entryId, { openedAt: Date.now() });
  },
});

/** Hides a received note and flags it for the owner to look at. */
export const report = mutation({
  args: { entryId: v.id("presents") },
  handler: async (ctx, { entryId }) => {
    const entry = await requireReceived(ctx, entryId);
    if (entry.receivedFrom && !entry.reportedAt) {
      await ctx.db.patch(entryId, { reportedAt: Date.now() });
    }
  },
});
