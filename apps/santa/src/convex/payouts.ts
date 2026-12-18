import { ConvexError, v } from "convex/values";
import { internal } from "./_generated/api";
import { action, internalMutation, query } from "./_generated/server";
import { authComponent, requireUser } from "./auth";
import {
  createRecipient,
  initiateTransfer,
  listBanks,
  resolveAccount,
  type Bank,
} from "./lib/paystack";
import { balanceFor } from "./lib/wallet";

/** Paystack won't send less than this. */
export const MIN_WITHDRAWAL = 100;

const accountNumber = v.string();

function cleanAccountNumber(value: string): string {
  const digits = value.replace(/\D/g, "");
  if (digits.length !== 10) {
    throw new ConvexError("Account numbers are 10 digits.");
  }
  return digits;
}

/** The signed-in person's balance and past withdrawals. */
export const wallet = query({
  args: {},
  handler: async (ctx) => {
    const user = await authComponent.safeGetAuthUser(ctx);
    if (!user) return null;
    const { balance, received, withdrawals } = await balanceFor(ctx, user._id);
    const latest = withdrawals[withdrawals.length - 1];
    return {
      balance,
      received,
      withdrawals: withdrawals
        .slice()
        .reverse()
        .map((w) => ({
          _id: w._id,
          amount: w.amount,
          status: w.status,
          bankName: w.bankName,
          accountNumber: `••••${w.accountNumber.slice(-4)}`,
          createdAt: w.createdAt,
        })),
      lastAccount: latest
        ? {
            bankCode: latest.bankCode,
            accountNumber: latest.accountNumber,
            accountName: latest.accountName,
          }
        : null,
    };
  },
});

export const banks = action({
  args: {},
  handler: async (): Promise<Bank[]> => {
    try {
      return await listBanks();
    } catch (error) {
      console.error(error);
      throw new ConvexError("Couldn't load banks. Try again.");
    }
  },
});

/** Looks up the name on an account, so people can check it before sending. */
export const lookupAccount = action({
  args: { bankCode: v.string(), accountNumber },
  handler: async (ctx, args): Promise<string> => {
    const identity = await ctx.auth.getUserIdentity();
    if (!identity) throw new ConvexError("Sign in first.");
    try {
      return await resolveAccount(
        cleanAccountNumber(args.accountNumber),
        args.bankCode,
      );
    } catch (error) {
      if (error instanceof ConvexError) throw error;
      throw new ConvexError("That account number doesn't match the bank.");
    }
  },
});

/** Sends the whole balance to a bank account. */
export const withdraw = action({
  args: { bankCode: v.string(), bankName: v.string(), accountNumber },
  handler: async (ctx, args): Promise<void> => {
    const number = cleanAccountNumber(args.accountNumber);
    let accountName: string;
    try {
      accountName = await resolveAccount(number, args.bankCode);
    } catch {
      throw new ConvexError("That account number doesn't match the bank.");
    }

    // Reserve the balance first so two clicks can't both pay out.
    const reference = `santa_out_${crypto.randomUUID().replace(/-/g, "")}`;
    const { amount }: { amount: number } = await ctx.runMutation(
      internal.payouts.reserve,
      {
        reference,
        bankCode: args.bankCode,
        bankName: args.bankName,
        accountNumber: number,
        accountName,
      },
    );

    try {
      const recipient = await createRecipient({
        name: accountName,
        accountNumber: number,
        bankCode: args.bankCode,
      });
      const transfer = await initiateTransfer({
        amountKobo: amount * 100,
        recipient,
        reference,
        reason: "Your Santa gift",
      });
      await ctx.runMutation(internal.payouts.update, {
        reference,
        transferCode: transfer.transfer_code,
        status: transfer.status === "success" ? "success" : undefined,
      });
    } catch (error) {
      console.error(error);
      await ctx.runMutation(internal.payouts.update, {
        reference,
        status: "failed",
      });
      throw new ConvexError(
        "Paystack couldn't send it just now. Your balance is untouched; try again later.",
      );
    }
  },
});

export const reserve = internalMutation({
  args: {
    reference: v.string(),
    bankCode: v.string(),
    bankName: v.string(),
    accountNumber: v.string(),
    accountName: v.string(),
  },
  handler: async (ctx, args) => {
    const user = await requireUser(ctx);
    const { balance, withdrawals } = await balanceFor(ctx, user._id);
    if (withdrawals.some((w) => w.status === "pending")) {
      throw new ConvexError("A withdrawal is already on its way.");
    }
    if (balance < MIN_WITHDRAWAL) {
      throw new ConvexError("There's nothing to withdraw yet.");
    }
    await ctx.db.insert("withdrawals", {
      userId: user._id,
      amount: balance,
      status: "pending",
      createdAt: Date.now(),
      ...args,
    });
    return { amount: balance };
  },
});

export const update = internalMutation({
  args: {
    reference: v.string(),
    transferCode: v.optional(v.string()),
    status: v.optional(
      v.union(v.literal("success"), v.literal("failed"), v.literal("reversed")),
    ),
  },
  handler: async (ctx, { reference, transferCode, status }) => {
    const withdrawal = await ctx.db
      .query("withdrawals")
      .withIndex("by_reference", (q) => q.eq("reference", reference))
      .unique();
    if (!withdrawal) return;
    // A final state from Paystack wins over anything we set ourselves.
    if (withdrawal.status === "success" && status !== "reversed") return;
    await ctx.db.patch(withdrawal._id, {
      ...(transferCode ? { transferCode } : {}),
      ...(status ? { status } : {}),
    });
  },
});
