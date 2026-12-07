import { defineArrayMember, defineField, defineType } from "sanity";

// An order, made by the Stripe webhook when a checkout is paid
// (app/api/stripe/webhook): who bought what, where it goes. Everything
// from Stripe is read-only; the shop marks it shipped ("Mark as shipped",
// sanity/orderActions) once it's packed and posted, adding a tracking
// number if there is one
export const ORDER_STATUSES = [
  { title: "To ship", value: "new" },
  { title: "Shipped", value: "shipped" },
  { title: "Cancelled", value: "cancelled" },
];

const kr = (ore?: number) =>
  ore == null ? "" : `${(ore / 100).toLocaleString("sv-SE")} kr`;

export default defineType({
  name: "order",
  title: "Order",
  type: "document",
  fieldsets: [
    { name: "stripe", title: "From Stripe", options: { collapsible: true } },
  ],
  fields: [
    defineField({
      name: "status",
      title: "Status",
      type: "string",
      options: { list: ORDER_STATUSES, layout: "radio", direction: "horizontal" },
      initialValue: "new",
      validation: (r) => r.required(),
    }),
    defineField({
      name: "shippedAt",
      title: "Shipped",
      type: "datetime",
      description: 'Set by "Mark as shipped"',
      readOnly: true,
      hidden: ({ document }) => !document?.shippedAt,
    }),
    defineField({
      name: "trackingNumber",
      title: "Tracking number",
      type: "string",
      description: "Optional: the parcel's tracking number, if it has one",
    }),
    defineField({
      name: "note",
      title: "Note",
      type: "text",
      rows: 2,
      description: "Optional: for the shop's own use (not shown to the buyer)",
    }),

    // ── From Stripe (read-only) ──
    defineField({
      name: "orderNumber",
      title: "Order number",
      type: "string",
      readOnly: true,
    }),
    defineField({
      name: "createdAt",
      title: "Paid",
      type: "datetime",
      readOnly: true,
    }),
    defineField({
      name: "kind",
      title: "Kind",
      type: "string",
      readOnly: true,
      options: {
        list: [
          { title: "Issues", value: "issues" },
          { title: "Subscription", value: "subscription" },
          { title: "Subscription + issues", value: "subscription+issues" },
        ],
      },
    }),
    defineField({
      name: "items",
      title: "Items",
      type: "array",
      readOnly: true,
      of: [
        defineArrayMember({
          type: "object",
          name: "orderItem",
          fields: [
            { name: "name", title: "Name", type: "string" },
            { name: "quantity", title: "Quantity", type: "number" },
            { name: "amount", title: "Amount (öre)", type: "number" },
            {
              name: "issue",
              title: "Issue",
              type: "reference",
              to: [{ type: "issue" }],
              weak: true,
            },
          ],
          preview: {
            select: { name: "name", quantity: "quantity", amount: "amount" },
            prepare: ({ name, quantity, amount }) => ({
              title: `${quantity ?? 1} × ${name ?? ""}`,
              subtitle: kr(amount),
            }),
          },
        }),
      ],
    }),
    defineField({
      name: "delivery",
      title: "Delivery",
      type: "string",
      description: "The shipping option chosen (or pickup at the office)",
      readOnly: true,
    }),
    defineField({
      name: "pickup",
      title: "Pickup at the office",
      type: "boolean",
      readOnly: true,
    }),
    defineField({
      name: "customer",
      title: "Customer",
      type: "object",
      readOnly: true,
      fields: [
        { name: "name", title: "Name", type: "string" },
        { name: "email", title: "Email", type: "string" },
        { name: "phone", title: "Phone", type: "string" },
      ],
    }),
    defineField({
      name: "address",
      title: "Shipping address",
      type: "object",
      readOnly: true,
      fields: [
        { name: "name", title: "Name", type: "string" },
        { name: "line1", title: "Address", type: "string" },
        { name: "line2", title: "Address line 2", type: "string" },
        { name: "postalCode", title: "Postal code", type: "string" },
        { name: "city", title: "City", type: "string" },
        { name: "state", title: "State / region", type: "string" },
        { name: "country", title: "Country", type: "string" },
      ],
    }),
    defineField({
      name: "shippingAmount",
      title: "Shipping (öre)",
      type: "number",
      readOnly: true,
      fieldset: "stripe",
    }),
    defineField({
      name: "total",
      title: "Total (öre)",
      type: "number",
      readOnly: true,
      fieldset: "stripe",
    }),
    defineField({
      name: "currency",
      title: "Currency",
      type: "string",
      readOnly: true,
      fieldset: "stripe",
    }),
    defineField({
      name: "stripeSessionId",
      title: "Stripe checkout session",
      type: "string",
      readOnly: true,
      fieldset: "stripe",
    }),
    defineField({
      name: "stripePaymentIntent",
      title: "Stripe payment",
      type: "url",
      description: "Opens the payment in the Stripe dashboard",
      readOnly: true,
      fieldset: "stripe",
    }),
  ],
  orderings: [
    {
      title: "Newest first",
      name: "createdAtDesc",
      by: [{ field: "createdAt", direction: "desc" }],
    },
    {
      title: "Oldest first",
      name: "createdAtAsc",
      by: [{ field: "createdAt", direction: "asc" }],
    },
  ],
  preview: {
    select: {
      orderNumber: "orderNumber",
      name: "customer.name",
      status: "status",
      total: "total",
      createdAt: "createdAt",
      pickup: "pickup",
    },
    prepare: ({ orderNumber, name, status, total, createdAt, pickup }) => {
      const label =
        ORDER_STATUSES.find((s) => s.value === status)?.title ?? status;
      const date = createdAt
        ? new Date(createdAt).toLocaleDateString("sv-SE")
        : "";
      return {
        title: `${orderNumber ?? "Order"} — ${name ?? ""}`,
        subtitle: [label, pickup ? "pickup" : null, kr(total), date]
          .filter(Boolean)
          .join(" · "),
      };
    },
  },
});
