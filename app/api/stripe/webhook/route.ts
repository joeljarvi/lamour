import { NextRequest, NextResponse } from "next/server";
import type Stripe from "stripe";
import { stripe } from "@/lib/stripe";
import { writeClient } from "@/lib/sanity/writeClient";

// Stripe calls this when something happens to a payment (set the endpoint
// up in Stripe: Developers → Webhooks → https://<site>/api/stripe/webhook,
// events checkout.session.completed and
// checkout.session.async_payment_succeeded, and put its signing secret in
// STRIPE_WEBHOOK_SECRET). Each call is checked against that secret, so
// only Stripe can trigger it
export async function POST(request: NextRequest) {
  const secret = process.env.STRIPE_WEBHOOK_SECRET;
  if (!stripe || !secret)
    return NextResponse.json({ error: "Stripe isn't set up" }, { status: 500 });

  const signature = request.headers.get("stripe-signature");
  if (!signature)
    return NextResponse.json({ error: "No signature" }, { status: 400 });

  let event;
  try {
    // The raw body, exactly as Stripe sent it (needed for the signature)
    event = stripe.webhooks.constructEvent(
      await request.text(),
      signature,
      secret,
    );
  } catch {
    return NextResponse.json({ error: "Invalid signature" }, { status: 400 });
  }

  switch (event.type) {
    // A checkout done: an order, saved in Sanity (Studio → Orders) once
    // it's paid. A payment that settles later (bank transfers…) comes
    // again as async_payment_succeeded
    case "checkout.session.completed":
    case "checkout.session.async_payment_succeeded": {
      const session = event.data.object;
      if (
        session.payment_status !== "paid" &&
        session.payment_status !== "no_payment_required"
      )
        break;
      try {
        await saveOrder(stripe, session.id);
      } catch (e) {
        // A failure answers 500, so Stripe tries again later (for up to 3
        // days): the order is saved once whatever was wrong is fixed
        console.error("[stripe] couldn't save the order", session.id, e);
        return NextResponse.json(
          { error: "Couldn't save the order" },
          { status: 500 },
        );
      }
      break;
    }
    case "invoice.paid":
      // A subscription renewed
      console.log(`[stripe] subscription paid: ${event.data.object.id}`);
      break;
  }

  return NextResponse.json({ received: true });
}

// The checkout session as an order document. Its id from the session's, so
// Stripe calling twice (it may) still makes one order; the shop's own
// changes (status, tracking number, note) are never overwritten
async function saveOrder(stripe: Stripe, sessionId: string) {
  if (!writeClient)
    throw new Error("SANITY_API_WRITE_TOKEN isn't set: orders can't be saved");

  const session = await stripe.checkout.sessions.retrieve(sessionId, {
    expand: ["line_items.data.price.product", "shipping_cost.shipping_rate"],
  });

  const items = (session.line_items?.data ?? []).map((line) => {
    const product = line.price?.product;
    const issueId =
      product && typeof product === "object" && !product.deleted
        ? product.metadata?.issueId
        : undefined;
    return {
      _key: line.id.slice(-12),
      _type: "orderItem",
      name: line.description ?? "",
      quantity: line.quantity ?? 1,
      amount: line.amount_total,
      ...(issueId
        ? { issue: { _type: "reference", _ref: issueId, _weak: true } }
        : {}),
    };
  });

  const rate = session.shipping_cost?.shipping_rate;
  const shippingRate = rate && typeof rate === "object" ? rate : null;
  const pickup = shippingRate?.metadata?.pickup === "true";
  const shipTo = session.collected_information?.shipping_details;
  const customer = session.customer_details;
  const paymentIntent =
    typeof session.payment_intent === "string"
      ? session.payment_intent
      : session.payment_intent?.id;
  const dashboard = `https://dashboard.stripe.com${session.livemode ? "" : "/test"}`;
  const created = new Date(session.created * 1000);

  await writeClient.createIfNotExists({
    _id: `order-${session.id}`,
    _type: "order",
    status: "new",
    // e.g. LL-251207-4F2A: the date paid, then the session's last letters
    orderNumber: `LL-${created.toISOString().slice(2, 10).replaceAll("-", "")}-${session.id.slice(-4).toUpperCase()}`,
    createdAt: created.toISOString(),
    kind: session.metadata?.kind ?? "issues",
    items,
    delivery: shippingRate?.display_name ?? (session.metadata?.delivery || ""),
    pickup,
    customer: {
      name: customer?.name ?? shipTo?.name ?? "",
      email: customer?.email ?? "",
      phone: customer?.phone ?? "",
    },
    ...(shipTo
      ? {
          address: {
            name: shipTo.name,
            line1: shipTo.address.line1 ?? "",
            line2: shipTo.address.line2 ?? "",
            postalCode: shipTo.address.postal_code ?? "",
            city: shipTo.address.city ?? "",
            state: shipTo.address.state ?? "",
            country: shipTo.address.country ?? "",
          },
        }
      : {}),
    shippingAmount: session.shipping_cost?.amount_total ?? 0,
    total: session.amount_total ?? 0,
    currency: session.currency ?? "sek",
    stripeSessionId: session.id,
    stripePaymentIntent: paymentIntent
      ? `${dashboard}/payments/${paymentIntent}`
      : session.subscription
        ? `${dashboard}/subscriptions/${typeof session.subscription === "string" ? session.subscription : session.subscription.id}`
        : undefined,
  });
}
