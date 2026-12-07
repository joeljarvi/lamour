import { NextRequest, NextResponse } from "next/server";
import type Stripe from "stripe";
import { stripe } from "@/lib/stripe";
import { client } from "@/lib/sanity/client";
import { shippingRatesQuery } from "@/lib/sanity/queries";
import {
  SHIPPING_ZONES,
  ZONE_COUNTRIES,
  shippingPrice,
  type ShippingRates,
  type ShippingZone,
} from "@/lib/shipping";

// Straight from Sanity (not its CDN): prices must be current
const sanity = client.withConfig({ useCdn: false });

// Kronor to öre (Stripe counts in the smallest unit)
const ore = (kr: number) => Math.round(kr * 100);

// The zone a country is shipped in (null: not one we ship to)
function zoneOf(country: string): ShippingZone | null {
  return (
    SHIPPING_ZONES.find((zone) =>
      (ZONE_COUNTRIES[zone] as readonly string[]).includes(country),
    ) ?? null
  );
}

// An error the checkout shows the buyer (runServerUpdate passes it on)
const fail = (message: string, status = 400) =>
  NextResponse.json({ type: "error", message }, { status });

// Called by the checkout (CheckoutClient) once the buyer's shipping address
// is complete: { sessionId, shippingDetails: { name, address } }. Sets the
// address on the Checkout Session and its shipping options for that
// country: the zone's price by the order's weight (the session's metadata,
// set when it was made), and pickup at the office (free) when offered in
// Shipping Rates. The browser can't set them itself (the session's
// permissions.update_shipping_details is server_only)
export async function POST(request: NextRequest) {
  if (!stripe)
    return fail("Stripe isn't set up (STRIPE_SECRET_KEY is missing)", 500);

  let body: {
    sessionId?: unknown;
    shippingDetails?: {
      name?: unknown;
      address?: Record<string, unknown>;
    };
  };
  try {
    body = await request.json();
  } catch {
    return fail("Invalid JSON");
  }
  const sessionId = typeof body.sessionId === "string" ? body.sessionId : "";
  const name = body.shippingDetails?.name;
  const address = body.shippingDetails?.address ?? {};
  const text = (key: string) =>
    typeof address[key] === "string" && (address[key] as string).trim()
      ? (address[key] as string).trim()
      : undefined;
  const country = text("country");
  const line1 = text("line1");
  if (!sessionId || typeof name !== "string" || !country || !line1)
    return fail("The address is incomplete");

  const session = await stripe.checkout.sessions
    .retrieve(sessionId)
    .catch(() => null);
  // Only an open one-off order (a subscription's zone is fixed)
  if (
    !session ||
    session.status !== "open" ||
    session.metadata?.kind !== "issues"
  )
    return fail("This checkout can't be changed any more", 409);
  const sv = session.locale === "sv";

  const zone = zoneOf(country);
  const notShipped = () =>
    fail(
      sv
        ? "Vi skickar inte dit än. Hör av dig så löser vi det."
        : "We don't ship there yet. Get in touch and we'll sort it out.",
      409,
    );
  // A country outside every zone: Stripe won't take the address at all
  if (!zone) return notShipped();
  const rates = await sanity.fetch<ShippingRates | null>(shippingRatesQuery);
  const grams = Number(session.metadata?.grams) || 0;
  const price = zone ? shippingPrice(rates, zone, grams) : null;
  const pickup = !!rates?.pickupEnabled;
  const pickupAddress = rates?.pickupAddress?.trim();

  const options: Stripe.Checkout.SessionUpdateParams.ShippingOption[] = [
    ...(price != null
      ? [
          {
            shipping_rate_data: {
              type: "fixed_amount" as const,
              display_name: sv ? "Frakt" : "Shipping",
              fixed_amount: { amount: ore(price), currency: "sek" },
            },
          },
        ]
      : []),
    // The extra options for this zone (express…): the price by weight
    // plus their extra; with a delivery estimate when given
    ...(price != null
      ? (rates?.extraOptions ?? [])
          .filter((o) => o.title && o.zones?.includes(zone))
          .map((o) => ({
            shipping_rate_data: {
              type: "fixed_amount" as const,
              display_name: ((!sv && o.titleEn) || o.title).slice(0, 100),
              fixed_amount: {
                amount: ore(price + Math.max(0, o.extra ?? 0)),
                currency: "sek",
              },
              ...(o.minDays != null || o.maxDays != null
                ? {
                    delivery_estimate: {
                      ...(o.minDays != null
                        ? {
                            minimum: {
                              unit: "business_day" as const,
                              value: o.minDays,
                            },
                          }
                        : {}),
                      ...(o.maxDays != null
                        ? {
                            maximum: {
                              unit: "business_day" as const,
                              value: o.maxDays,
                            },
                          }
                        : {}),
                    },
                  }
                : {}),
            },
          }))
      : []),
    ...(pickup
      ? [
          {
            shipping_rate_data: {
              type: "fixed_amount" as const,
              display_name: (
                (sv ? "Hämtas på kontoret" : "Pickup at the office") +
                (pickupAddress ? `: ${pickupAddress}` : "")
              ).slice(0, 100),
              fixed_amount: { amount: 0, currency: "sek" },
              // Read by the webhook: the order is picked up, not posted
              metadata: { pickup: "true" },
            },
          },
        ]
      : []),
  ];
  if (options.length === 0) return notShipped();

  try {
    await stripe.checkout.sessions.update(sessionId, {
      collected_information: {
        shipping_details: {
          name: name.trim(),
          address: {
            country,
            line1,
            line2: text("line2"),
            city: text("city"),
            postal_code: text("postal_code"),
            state: text("state"),
          },
        },
      },
      shipping_options: options,
      metadata: { ...session.metadata, delivery: zone },
    });
  } catch (e) {
    return fail(e instanceof Error ? e.message : "Stripe error", 502);
  }

  return NextResponse.json({ type: "success" });
}
