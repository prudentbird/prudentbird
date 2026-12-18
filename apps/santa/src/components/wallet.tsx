"use client";

import { useEffect, useState } from "react";
import { useAction, useQuery } from "convex/react";
import { ConvexError } from "convex/values";
import { api } from "~/convex/_generated/api";
import { formatNaira } from "~/convex/lib/gifts";
import { Button } from "~/components/ui/button";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetTitle,
} from "~/components/ui/sheet";

const STATUS_LABEL = {
  pending: "On its way",
  success: "Sent",
  failed: "Didn’t go through, back in your balance",
  reversed: "Returned to your balance",
} as const;

/** Balance from received gifts, a way to withdraw it, and past withdrawals. */
export function Wallet() {
  const wallet = useQuery(api.payouts.wallet);
  const [open, setOpen] = useState(false);
  if (!wallet || wallet.received === 0) return null;

  return (
    <section className="flex flex-col gap-5 rounded-[28px] bg-surface p-6 sm:flex-row sm:items-center sm:justify-between sm:p-8">
      <div>
        <p className="text-ink-2">Ready to withdraw</p>
        <p className="font-display text-5xl font-semibold tracking-[-0.03em] tabular-nums">
          {formatNaira(wallet.balance)}
        </p>
        {wallet.withdrawals.length ? (
          <ul className="mt-3 flex flex-col gap-1 text-sm text-ink-2">
            {wallet.withdrawals.slice(0, 3).map((w) => (
              <li key={w._id} className="tabular-nums">
                {formatNaira(w.amount)} to {w.bankName} {w.accountNumber}:{" "}
                {STATUS_LABEL[w.status]}
              </li>
            ))}
          </ul>
        ) : null}
      </div>
      <Button
        size="lg"
        disabled={wallet.balance < 100}
        onClick={() => setOpen(true)}
      >
        Withdraw to bank
      </Button>
      <Sheet open={open} onOpenChange={setOpen}>
        <SheetContent>
          <WithdrawForm
            amount={wallet.balance}
            last={wallet.lastAccount}
            onDone={() => setOpen(false)}
          />
        </SheetContent>
      </Sheet>
    </section>
  );
}

function WithdrawForm({
  amount,
  last,
  onDone,
}: {
  amount: number;
  last: { bankCode: string; accountNumber: string; accountName: string } | null;
  onDone: () => void;
}) {
  const loadBanks = useAction(api.payouts.banks);
  const lookup = useAction(api.payouts.lookupAccount);
  const withdraw = useAction(api.payouts.withdraw);
  const [banks, setBanks] = useState<{ name: string; code: string }[] | null>(
    null,
  );
  const [bankCode, setBankCode] = useState(last?.bankCode ?? "");
  const [number, setNumber] = useState(last?.accountNumber ?? "");
  const [name, setName] = useState<string | null>(last?.accountName ?? null);
  const [checking, setChecking] = useState(false);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    loadBanks()
      .then(setBanks)
      .catch(() => setError("Couldn't load banks. Close this and try again."));
  }, [loadBanks]);

  // Look the name up as soon as there's a full account number.
  useEffect(() => {
    if (!bankCode || number.length !== 10) return;
    if (last && bankCode === last.bankCode && number === last.accountNumber)
      return;
    let live = true;
    /* eslint-disable react-hooks/set-state-in-effect -- lookup lifecycle */
    setChecking(true);
    setName(null);
    setError(null);
    /* eslint-enable react-hooks/set-state-in-effect */
    lookup({ bankCode, accountNumber: number })
      .then((found) => live && setName(found))
      .catch(
        (err) =>
          live &&
          setError(
            err instanceof ConvexError
              ? String(err.data)
              : "Couldn't check that account.",
          ),
      )
      .finally(() => live && setChecking(false));
    return () => {
      live = false;
    };
  }, [bankCode, number, lookup, last]);

  const send = async () => {
    const bank = banks?.find((b) => b.code === bankCode);
    if (!bank) return;
    setSending(true);
    setError(null);
    try {
      await withdraw({ bankCode, bankName: bank.name, accountNumber: number });
      onDone();
    } catch (err) {
      setError(
        err instanceof ConvexError
          ? String(err.data)
          : "Couldn't send it. Try again.",
      );
      setSending(false);
    }
  };

  const field =
    "h-12 w-full rounded-xl border border-line bg-surface px-4 text-[15px] outline-none transition-colors focus:border-ink-3";

  return (
    <div className="flex flex-col gap-6 p-6 pt-8">
      <div className="flex flex-col gap-1">
        <SheetTitle className="font-display text-[28px] font-semibold tracking-[-0.02em]">
          Withdraw {formatNaira(amount)}
        </SheetTitle>
        <SheetDescription className="text-ink-2">
          The whole balance goes to one Nigerian bank account.
        </SheetDescription>
      </div>

      <label className="flex flex-col gap-2">
        <span className="text-sm font-medium">Bank</span>
        <select
          value={bankCode}
          onChange={(e) => {
            setBankCode(e.target.value);
            setName(null);
          }}
          disabled={!banks}
          className={field}
        >
          <option value="">
            {banks ? "Choose your bank" : "Loading banks…"}
          </option>
          {banks?.map((bank) => (
            <option key={bank.code} value={bank.code}>
              {bank.name}
            </option>
          ))}
        </select>
      </label>

      <label className="flex flex-col gap-2">
        <span className="text-sm font-medium">Account number</span>
        <input
          inputMode="numeric"
          autoComplete="off"
          value={number}
          onChange={(e) => {
            setNumber(e.target.value.replace(/\D/g, "").slice(0, 10));
            setName(null);
          }}
          placeholder="10 digits"
          className={`${field} tabular-nums`}
        />
        <span className="min-h-5 text-sm text-ink-2">
          {checking ? "Checking…" : name ? name : ""}
        </span>
      </label>

      <div className="flex flex-col gap-2">
        <Button size="lg" onClick={send} disabled={!name || sending}>
          {sending
            ? "Sending…"
            : name
              ? `Send to ${name.split(" ")[0]}`
              : "Send"}
        </Button>
        {error ? <p className="text-center text-sm text-red">{error}</p> : null}
      </div>
    </div>
  );
}
