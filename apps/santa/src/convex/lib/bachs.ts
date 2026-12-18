/*
 * Bachs (https://docs.bachs.io): hosted checkout for collecting naira, and
 * payouts to Nigerian bank accounts. Amounts are decimal strings in naira,
 * not kobo. The key's prefix picks the environment.
 */

function secretKey(): string {
  const key = process.env.BACHS_SECRET_KEY;
  if (!key) throw new Error("BACHS_SECRET_KEY is not set");
  return key;
}

function baseUrl(): string {
  return secretKey().startsWith("sk_live_")
    ? "https://api.bachs.io"
    : "https://sandbox-api.bachs.io";
}

/** Naira as Bachs wants it: "5500.00". */
export function toAmount(naira: number): string {
  return naira.toFixed(2);
}

/** A Bachs amount string back to whole kobo, for exact comparison. */
export function toKobo(amount: string): number {
  return Math.round(Number.parseFloat(amount) * 100);
}

/** A refusal from Bachs, with its HTTP status. */
export class BachsError extends Error {
  constructor(
    message: string,
    readonly status: number,
  ) {
    super(message);
  }
}

async function call<T>(
  path: string,
  init?: RequestInit & { idempotencyKey?: string },
): Promise<T> {
  const res = await fetch(`${baseUrl()}${path}`, {
    ...init,
    headers: {
      Authorization: `Bearer ${secretKey()}`,
      "Content-Type": "application/json",
      ...(init?.idempotencyKey
        ? { "Idempotency-Key": init.idempotencyKey }
        : {}),
    },
  });
  const body = (await res.json().catch(() => ({}))) as T & {
    detail?: string;
    error_code?: string;
  };
  if (!res.ok) {
    throw new BachsError(
      `Bachs ${path}: ${res.status} ${body.error_code ?? ""} ${body.detail ?? ""}`,
      res.status,
    );
  }
  return body;
}

export function createCheckout(input: {
  email: string;
  amount: number;
  reference: string;
  successUrl: string;
  cancelUrl: string;
  metadata: Record<string, string>;
}) {
  return call<{ checkout_id: string; checkout_url: string }>(
    "/v1/checkout-sessions",
    {
      method: "POST",
      idempotencyKey: input.reference,
      body: JSON.stringify({
        pricing: {
          currency: "NGN",
          amount: toAmount(input.amount),
          price_type: "fixed",
        },
        customer: { email: input.email },
        payment_method_types: ["NGN_CARD", "NGN_BANK_TRANSFER"],
        success_url: input.successUrl,
        cancel_url: input.cancelUrl,
        reference: input.reference,
        metadata: input.metadata,
      }),
    },
  );
}

export type Checkout = {
  checkout_id: string;
  status: "open" | "completed" | "expired" | "cancelled";
  payment_status: string;
  amount: string;
  currency: string;
  reference: string | null;
  charge: { amount_paid?: string; currency?: string; status?: string } | null;
};

export function getCheckout(checkoutId: string) {
  return call<Checkout>(
    `/v1/checkout-sessions/${encodeURIComponent(checkoutId)}`,
  );
}

export type Bank = { name: string; code: string };

export async function listBanks(): Promise<Bank[]> {
  const data = await call<{ banks: Bank[] }>("/v1/reference/banks?country=NG");
  return data.banks;
}

/** The name on a Nigerian account, or null when the bank can't find it. */
export async function resolveAccount(accountNumber: string, bankCode: string) {
  const data = await call<{ resolved: boolean; account_name: string | null }>(
    "/v1/misc/bank-accounts/resolve",
    {
      method: "POST",
      body: JSON.stringify({
        account_number: accountNumber,
        bank_code: bankCode,
        country: "NG",
      }),
    },
  );
  return data.resolved ? data.account_name : null;
}

/** Saves a bank account to pay out to. Bachs resolves the holder's name. */
export function createDestination(input: {
  accountNumber: string;
  bankCode: string;
  label: string;
}) {
  return call<{ id: string; is_usable: boolean; account_name: string | null }>(
    "/v1/payouts/destinations",
    {
      method: "POST",
      body: JSON.stringify({
        type: "bank_account",
        currency: "NGN",
        bank_code: input.bankCode,
        account_number: input.accountNumber,
        name: input.label,
      }),
    },
  );
}

export type PayoutStatus = "pending" | "processing" | "completed" | "failed";

/** Sends `amount` naira; Bachs adds its own fee on top from our balance. */
export function createPayout(input: {
  destination: string;
  amount: number;
  reference: string;
  narration: string;
}) {
  return call<{ id: string; status: PayoutStatus }>("/v1/payouts", {
    method: "POST",
    idempotencyKey: input.reference,
    body: JSON.stringify({
      destination: input.destination,
      amount: toAmount(input.amount),
      reference: input.reference,
      narration: input.narration,
    }),
  });
}

const TOLERANCE_SECONDS = 300;

async function hmacHex(secret: string, message: string) {
  const key = await crypto.subtle.importKey(
    "raw",
    new TextEncoder().encode(secret),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"],
  );
  const mac = await crypto.subtle.sign(
    "HMAC",
    key,
    new TextEncoder().encode(message),
  );
  return [...new Uint8Array(mac)]
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
}

function safeEqual(a: string, b: string) {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return diff === 0;
}

/**
 * Bachs signs `{timestamp}.{raw body}` with HMAC-SHA256 and the endpoint's
 * secret. `X-Bachs-Signature-V2` is `t=…,v1=…` and may carry several `v1`
 * values while a secret is being rotated.
 */
export async function isValidSignature(body: string, headers: Headers) {
  const secret = process.env.BACHS_WEBHOOK_SECRET;
  if (!secret) throw new Error("BACHS_WEBHOOK_SECRET is not set");

  let timestamp = headers.get("x-bachs-timestamp");
  let signatures: string[] = [];
  const v2 = headers.get("x-bachs-signature-v2");
  if (v2) {
    for (const part of v2.split(",")) {
      const [key, value] = part.trim().split("=", 2);
      if (key === "t" && value) timestamp = value;
      if (key === "v1" && value) signatures.push(value);
    }
  } else {
    const v1 = headers.get("x-bachs-signature");
    if (v1) signatures = [v1];
  }
  if (!timestamp || signatures.length === 0) return false;

  const age = Math.abs(Date.now() / 1000 - Number(timestamp));
  if (!Number.isFinite(age) || age > TOLERANCE_SECONDS) return false;

  const expected = await hmacHex(secret, `${timestamp}.${body}`);
  return signatures.some((signature) => safeEqual(expected, signature));
}
