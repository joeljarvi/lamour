import { defineArrayMember, defineField, defineType } from "sanity";

// One shipping zone's price steps by the order's total weight: each step
// "up to N grams costs M kr", the first step the order's weight fits in
// applies (an order heavier than every step pays the last, heaviest one)
const zoneRates = (name: string, title: string, description: string) =>
  defineField({
    name,
    title,
    description,
    type: "array",
    of: [
      defineArrayMember({
        type: "object",
        name: "rate",
        fields: [
          defineField({
            name: "maxWeight",
            title: "Up to (grams)",
            type: "number",
            validation: (r) => r.required().positive(),
          }),
          defineField({
            name: "price",
            title: "Price (kr)",
            type: "number",
            validation: (r) => r.required().min(0),
          }),
        ],
        preview: {
          select: { maxWeight: "maxWeight", price: "price" },
          prepare: ({ maxWeight, price }) => ({
            title: `Up to ${maxWeight ?? "?"} g — ${price ?? "?"} kr`,
          }),
        },
      }),
    ],
  });

// Shipping prices for single-issue orders, by where they're sent and how
// much the order weighs (each issue's Weight, times how many). Used by the
// checkout; a zone without any steps can't be shipped to
export default defineType({
  name: "shippingRates",
  title: "Shipping Rates",
  type: "document",
  fields: [
    zoneRates("sweden", "Sweden", "Orders sent within Sweden"),
    zoneRates(
      "europe",
      "Europe",
      "The EU (outside Sweden), Norway, Iceland, Switzerland and the UK",
    ),
    zoneRates("world", "Rest of the world", "Everywhere else"),
    // More ways to send an order (express, tracked…): offered at checkout
    // next to the standard shipping once the buyer's address is given
    defineField({
      name: "extraOptions",
      title: "Extra shipping options",
      description:
        "More ways to send an order (e.g. Express, Tracked), shown at checkout next to the standard shipping. Each costs the zone's price by weight plus its own extra",
      type: "array",
      of: [
        defineArrayMember({
          type: "object",
          name: "shippingOption",
          fields: [
            defineField({
              name: "title",
              title: "Name (Swedish)",
              type: "string",
              description: "e.g. “Express”, “Spårbar”",
              validation: (r) => r.required(),
            }),
            defineField({
              name: "titleEn",
              title: "Name (English)",
              type: "string",
              description:
                "Shown on the English site (the Swedish one if empty)",
            }),
            defineField({
              name: "zones",
              title: "Offered to",
              type: "array",
              of: [{ type: "string" }],
              options: {
                list: [
                  { title: "Sweden", value: "sweden" },
                  { title: "Europe", value: "europe" },
                  { title: "Rest of the world", value: "world" },
                ],
                layout: "grid",
              },
              validation: (r) => r.required().min(1),
            }),
            defineField({
              name: "extra",
              title: "Extra (kr)",
              type: "number",
              description:
                "Added to the zone's price by weight (0: the same price)",
              initialValue: 0,
              validation: (r) => r.required().min(0),
            }),
            defineField({
              name: "minDays",
              title: "Delivery, at the earliest (business days)",
              type: "number",
              validation: (r) => r.min(0).integer(),
            }),
            defineField({
              name: "maxDays",
              title: "Delivery, at the latest (business days)",
              type: "number",
              validation: (r) => r.min(0).integer(),
            }),
          ],
          preview: {
            select: { title: "title", extra: "extra", zones: "zones" },
            prepare: ({ title, extra, zones }) => ({
              title: `${title ?? "?"} (+${extra ?? 0} kr)`,
              subtitle: (zones ?? []).join(", "),
            }),
          },
        }),
      ],
    }),
    // Picking the order up at the office instead of having it sent
    defineField({
      name: "pickupEnabled",
      title: "Offer pickup at the office",
      type: "boolean",
      description:
        "On: “Pick up at our office” is offered at checkout, free, with no shipping address asked for",
      initialValue: false,
    }),
    defineField({
      name: "pickupAddress",
      title: "Pickup address",
      type: "text",
      rows: 3,
      description:
        "Where and when orders can be picked up, e.g. “Götgatan 1, Stockholm. Vardagar 10–16”. Shown at checkout",
      hidden: ({ document }) => !document?.pickupEnabled,
    }),
  ],
  preview: { prepare: () => ({ title: "Shipping Rates" }) },
});
