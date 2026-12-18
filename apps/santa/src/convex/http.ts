import { httpRouter } from "convex/server";
import { internal } from "./_generated/api";
import { httpAction } from "./_generated/server";
import { authComponent, createAuth } from "./auth";
import { isValidSignature } from "./lib/paystack";

const http = httpRouter();

authComponent.registerRoutes(http, createAuth);

http.route({
  path: "/paystack/webhook",
  method: "POST",
  handler: httpAction(async (ctx, request) => {
    const body = await request.text();
    const signature = request.headers.get("x-paystack-signature");
    if (!(await isValidSignature(body, signature))) {
      return new Response("Invalid signature", { status: 401 });
    }

    const event = JSON.parse(body) as {
      event: string;
      data: { reference: string; amount: number; currency: string };
    };
    if (event.event.startsWith("transfer.")) {
      const status = {
        "transfer.success": "success",
        "transfer.failed": "failed",
        "transfer.reversed": "reversed",
      }[event.event] as "success" | "failed" | "reversed" | undefined;
      if (status) {
        await ctx.runMutation(internal.payouts.update, {
          reference: event.data.reference,
          status,
        });
      }
    } else if (event.event === "charge.success") {
      await ctx.runMutation(internal.orders.markPaid, {
        reference: event.data.reference,
        amountKobo: event.data.amount,
        currency: event.data.currency,
      });
    }
    return new Response(null, { status: 200 });
  }),
});

export default http;
