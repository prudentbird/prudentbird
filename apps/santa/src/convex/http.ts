import { httpRouter } from "convex/server";
import { internal } from "./_generated/api";
import { httpAction } from "./_generated/server";
import { authComponent, createAuth } from "./auth";
import { isValidSignature } from "./lib/bachs";
import { siteOrigin } from "./lib/origins";

const http = httpRouter();

authComponent.registerRoutes(http, createAuth);

type BachsEvent =
  | {
      type: "collection.succeeded";
      data: { reference: string | null; amount: string; currency: string };
    }
  | {
      type: "checkout.completed";
      data: {
        reference: string | null;
        payment_status: string;
        amount: string;
        currency: string;
      };
    }
  | {
      type: "payout.paid" | "payout.failed";
      data: { reference: string | null };
    }
  | { type: string; data: unknown };

// Bachs only returns buyers to public URLs, so checkout comes back here
// (the deployment's .convex.site address) and we bounce them to the site.
// `to` is checked against SITE_URL / TRUSTED_ORIGINS, so this can't be used
// as an open redirect.
http.route({
  path: "/checkout/return",
  method: "GET",
  handler: httpAction(async (_ctx, req) => {
    const params = new URL(req.url).searchParams;
    // Back to the address they paid from, if it's one of ours.
    const target = new URL(siteOrigin(params.get("to")));
    const checkoutId = params.get("checkout_id");
    if (params.get("cancel") === "1") {
      const gift = params.get("gift");
      if (gift && /^[a-z-]+$/.test(gift)) target.searchParams.set("gift", gift);
    } else {
      target.pathname = "/thanks";
      if (checkoutId) target.searchParams.set("checkout_id", checkoutId);
    }
    return Response.redirect(target.toString(), 302);
  }),
});

http.route({
  path: "/bachs/webhook",
  method: "POST",
  handler: httpAction(async (ctx, request) => {
    const body = await request.text();
    if (!(await isValidSignature(body, request.headers))) {
      return new Response("Invalid signature", { status: 401 });
    }

    // Deliveries can repeat or arrive out of order; every handler below is
    // safe to run more than once.
    const event = JSON.parse(body) as BachsEvent;
    switch (event.type) {
      case "collection.succeeded":
      case "checkout.completed": {
        const data = (
          event as Extract<BachsEvent, { type: "checkout.completed" }>
        ).data;
        if (
          event.type === "checkout.completed" &&
          data.payment_status !== "paid"
        )
          break;
        if (!data.reference?.startsWith("santa_")) break;
        await ctx.runMutation(internal.orders.markPaid, {
          reference: data.reference,
          amount: data.amount,
          currency: data.currency,
        });
        break;
      }
      case "payout.paid":
      case "payout.failed": {
        const { reference } = (event as { data: { reference: string | null } })
          .data;
        if (!reference) break;
        await ctx.runMutation(internal.payouts.update, {
          reference,
          status: event.type === "payout.paid" ? "success" : "failed",
        });
        break;
      }
    }
    return new Response(null, { status: 200 });
  }),
});

export default http;
