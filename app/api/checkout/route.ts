import { NextRequest, NextResponse } from "next/server";
import type Stripe from "stripe";
import { stripe } from "@/lib/stripe";
import { client } from "@/lib/sanity/client";
import { urlFor } from "@/lib/sanity/image";
import {
  checkoutIssuesQuery,
  shippingRatesQuery,
  subscriptionPlanQuery,
} from "@/lib/sanity/queries";
import {
  shippingPrice,
  ZONE_COUNTRIES,
  type ShippingRates,
  type ShippingZone,
} from "@/lib/shipping";
import { issueTitle } from "@/lib/issueTitle";
import { routing } from "@/i18n/routing";

// Straight from Sanity (not its CDN): prices must be current
const sanity = client.withConfig({ useCdn: false });

type CheckoutIssue = {
  _id: string;
  title: string;
  issueNumber: number;
  price?: number;
  weight?: number;
  inStock?: boolean;
  cover?: { asset?: unknown };
};

type Plan = {
  _id: string;
  title: string;
  description?: string;
  price: number;
  interval: "month" | "year";
  intervalCount?: number;
  zone: ShippingZone;
};

// Kronor to öre (Stripe counts in the smallest unit)
const ore = (kr: number) => Math.round(kr * 100);

const error = (message: string, status = 400) =>
  NextResponse.json({ error: message }, { status });

// Starts a Stripe Checkout (Checkout Elements: our own checkout page,
// built from Stripe's fields) and returns its client secret, and whether
// its shipping is set from the address (dynamicShipping), for either
//  - the cart: { items: [{ id, quantity, subscription? }], locale }
//    — issues (prices, titles and weights from Sanity; the shipping
//    options set by /api/checkout/shipping from the buyer's address, by
//    their total weight; pickup at the office among them when offered) and
//    at most one
//    subscription plan (subscription: true; its price and interval from
//    Sanity, shipping included; then everything goes to the plan's zone,
//    the issues and their shipping charged with its first payment); or
//  - just a subscription: { planId, locale } (older links, ?plan=).
// The browser only says what and where; it never sets a price
export async function POST(request: NextRequest) {
  if (!stripe)
    return error("Stripe isn't set up (STRIPE_SECRET_KEY is missing)", 500);

  let body: {
    items?: { id?: unknown; quantity?: unknown; subscription?: unknown }[];
    zone?: unknown;
    planId?: unknown;
    locale?: unknown;
  };
  try {
    body = await request.json();
  } catch {
    return error("Invalid JSON");
  }

  const locale =
    typeof body.locale === "string" &&
    (routing.locales as readonly string[]).includes(body.locale)
      ? body.locale
      : routing.defaultLocale;
  // Where Stripe sends the buyer afterwards (English has no prefix)
  const returnUrl = `${request.nextUrl.origin}${
    locale === routing.defaultLocale ? "" : `/${locale}`
  }/checkout/return?session_id={CHECKOUT_SESSION_ID}`;
  const stripeLocale = locale === "sv" ? "sv" : "en";

  // ── A subscription ──
  if (typeof body.planId === "string") {
    const plan = await sanity.fetch<Plan | null>(subscriptionPlanQuery, {
      id: body.planId,
    });
    if (!plan) return error("That subscription isn't offered", 404);

    const session = await stripe.checkout.sessions.create({
      ui_mode: "elements",
      mode: "subscription",
      locale: stripeLocale,
      return_url: returnUrl,
      line_items: [
        {
          quantity: 1,
          price_data: {
            currency: "sek",
            unit_amount: ore(plan.price),
            recurring: {
              interval: plan.interval,
              interval_count: plan.intervalCount ?? 1,
            },
            product_data: {
              name: plan.title,
              ...(plan.description ? { description: plan.description } : {}),
            },
          },
        },
      ],
      shipping_address_collection: {
        allowed_countries: [...ZONE_COUNTRIES[plan.zone]],
      },
      metadata: { kind: "subscription", planId: plan._id },
    });
    return NextResponse.json({
      clientSecret: session.client_secret,
      dynamicShipping: false,
    });
  }

  // ── The cart: issues, and at most one subscription plan ──
  // Each issue once, with a sensible quantity (1–20); the (first) plan
  const quantities = new Map<string, number>();
  let planId: string | null = null;
  for (const item of body.items ?? []) {
    if (typeof item.id !== "string") continue;
    if (item.subscription === true) {
      planId ??= item.id;
      continue;
    }
    const quantity = Number(item.quantity);
    if (!Number.isInteger(quantity)) continue;
    quantities.set(
      item.id,
      Math.min(20, Math.max(1, (quantities.get(item.id) ?? 0) + quantity)),
    );
  }
  if (quantities.size === 0 && !planId) return error("The cart is empty");

  const [issues, rates, plan] = await Promise.all([
    quantities.size > 0
      ? sanity.fetch<CheckoutIssue[]>(checkoutIssuesQuery, {
          ids: [...quantities.keys()],
        })
      : Promise.resolve([] as CheckoutIssue[]),
    sanity.fetch<ShippingRates | null>(shippingRatesQuery),
    planId
      ? sanity.fetch<Plan | null>(subscriptionPlanQuery, { id: planId })
      : Promise.resolve(null),
  ]);
  if (planId && !plan) return error("That subscription isn't offered", 404);
  if (issues.length !== quantities.size)
    return error("Something in the cart is no longer for sale", 409);
  const unavailable = issues.find(
    (issue) => issue.inStock === false || issue.price == null,
  );
  if (unavailable)
    return error(
      `${issueTitle(unavailable.title)} can't be bought right now`,
      409,
    );

  // The issues' total weight (an issue without a weight in Sanity counts
  // as 0 g): the shipping price follows from it
  const grams = issues.reduce(
    (sum, issue) => sum + (issue.weight ?? 0) * quantities.get(issue._id)!,
    0,
  );

  // Without a subscription: the shipping is chosen in the checkout once
  // the buyer has given their address (/api/checkout/shipping sets the
  // options for its country, pickup at the office among them when offered)
  const dynamic = !plan;

  // With a subscription everything is posted to the plan's zone: the
  // issues' shipping by their weight, charged once as a line of its own
  // (Stripe's shipping options are for one-off payments)
  const shipping =
    plan && issues.length > 0 ? shippingPrice(rates, plan.zone, grams) : 0;
  if (shipping == null)
    return error("There's no shipping price for that destination yet", 409);
  const shippingName = locale === "sv" ? "Frakt" : "Shipping";

  const lineItems: Stripe.Checkout.SessionCreateParams.LineItem[] = [
    // The subscription: charged every period (shipping included)
    ...(plan
      ? [
          {
            quantity: 1,
            price_data: {
              currency: "sek",
              unit_amount: ore(plan.price),
              recurring: {
                interval: plan.interval,
                interval_count: plan.intervalCount ?? 1,
              },
              product_data: {
                name: plan.title,
                ...(plan.description ? { description: plan.description } : {}),
              },
            },
          },
        ]
      : []),
    // The issues: charged once
    ...issues.map((issue) => ({
      quantity: quantities.get(issue._id)!,
      price_data: {
        currency: "sek",
        unit_amount: ore(issue.price!),
        product_data: {
          name: `#${issue.issueNumber} — ${issueTitle(issue.title)}`,
          ...(issue.cover?.asset
            ? {
                images: [
                  urlFor(issue.cover as Parameters<typeof urlFor>[0])
                    .width(600)
                    .url(),
                ],
              }
            : {}),
          metadata: { issueId: issue._id },
        },
      },
    })),
    // With a subscription the issues' shipping is a line of its own,
    // charged once (Stripe's shipping options are for one-off payments)
    ...(plan && shipping > 0
      ? [
          {
            quantity: 1,
            price_data: {
              currency: "sek",
              unit_amount: ore(shipping),
              product_data: { name: shippingName },
            },
          },
        ]
      : []),
  ];

  const session = await stripe.checkout.sessions.create({
    ui_mode: "elements",
    // A subscription in the cart: a subscription checkout (the issues and
    // their shipping on its first payment); otherwise a one-off payment
    mode: plan ? "subscription" : "payment",
    locale: stripeLocale,
    return_url: returnUrl,
    line_items: lineItems,
    // The address: in the plan's zone with a subscription; otherwise
    // anywhere shipped to, the shipping options set from our server once
    // it's given (server_only: the browser can't change the address or
    // the options itself)
    shipping_address_collection: {
      allowed_countries: plan
        ? [...ZONE_COUNTRIES[plan.zone]]
        : [
            ...ZONE_COUNTRIES.sweden,
            ...ZONE_COUNTRIES.europe,
            ...ZONE_COUNTRIES.world,
          ],
    },
    ...(dynamic
      ? { permissions: { update_shipping_details: "server_only" as const } }
      : {}),
    metadata: {
      kind: plan
        ? issues.length
          ? "subscription+issues"
          : "subscription"
        : "issues",
      ...(plan ? { delivery: plan.zone, planId: plan._id } : {}),
      grams: String(grams),
    },
  });

  return NextResponse.json({
    clientSecret: session.client_secret,
    dynamicShipping: dynamic,
  });
}
