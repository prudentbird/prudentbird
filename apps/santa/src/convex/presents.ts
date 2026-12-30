import { ConvexError, v } from "convex/values";
import type { Id } from "./_generated/dataModel";
import {
  internalMutation,
  mutation,
  type MutationCtx,
} from "./_generated/server";
import { requireUser } from "./auth";
import { emailKey } from "./lib/email";
import { getGift, MAX_PER_PERSON } from "./lib/gifts";
import { noteProblem } from "./lib/note";
import { phaseAt, seasonFor } from "./lib/season";

async function isOpen(ctx: MutationCtx, season: number, now: number) {
  const drawn = await ctx.db
    .query("draws")
    .withIndex("by_season", (q) => q.eq("season", season))
    .unique();
  return phaseAt(season, now, !!drawn) === "open";
}

function checkNote(raw: string): string {
  const note = raw.trim();
  const problem = noteProblem(note);
  if (problem) throw new ConvexError(problem);
  return note;
}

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

export const open = mutation({
  args: { entryId: v.id("presents") },
  handler: async (ctx, { entryId }) => {
    const entry = await requireReceived(ctx, entryId);
    if (!entry.openedAt) await ctx.db.patch(entryId, { openedAt: Date.now() });
  },
});

export const report = mutation({
  args: { entryId: v.id("presents") },
  handler: async (ctx, { entryId }) => {
    const entry = await requireReceived(ctx, entryId);
    if (entry.receivedFrom && !entry.reportedAt) {
      await ctx.db.patch(entryId, { reportedAt: Date.now() });
    }
  },
});

export const addPersonal = internalMutation({
  args: {
    email: v.string(),
    name: v.string(),
    giftId: v.string(),
    note: v.string(),
    from: v.string(),
    senderEmail: v.string(),
  },
  handler: async (ctx, { email, senderEmail, ...rest }) => {
    const gift = { ...rest, senderKey: emailKey(senderEmail) };
    if (!getGift(gift.giftId)) throw new Error(`No gift "${gift.giftId}"`);
    if (!gift.note.trim()) throw new Error("The note is empty");

    const key = emailKey(email);
    const existing = await ctx.db
      .query("personalGifts")
      .withIndex("by_email", (q) => q.eq("emailKey", key))
      .unique();
    if (
      existing?.openedAt &&
      (existing.note !== gift.note || existing.giftId !== gift.giftId)
    ) {
      throw new Error("It has already been opened");
    }
    if (existing) {
      await ctx.db.patch(existing._id, gift);
      return existing._id;
    }
    return await ctx.db.insert("personalGifts", { emailKey: key, ...gift });
  },
});

export const openPersonal = mutation({
  args: { giftId: v.id("personalGifts") },
  handler: async (ctx, { giftId }) => {
    const user = await requireUser(ctx);
    const gift = await ctx.db.get(giftId);
    if (!gift || gift.emailKey !== emailKey(user.email)) {
      throw new ConvexError("That isn't in your stocking.");
    }
    if (!gift.openedAt) await ctx.db.patch(giftId, { openedAt: Date.now() });
  },
});
