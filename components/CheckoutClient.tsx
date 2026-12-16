"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { useLocale, useTranslations } from "next-intl";
import { loadStripe, type Appearance } from "@stripe/stripe-js";
import {
  CheckoutElementsProvider,
  PaymentElement,
  ShippingAddressElement,
  useCheckoutElements,
} from "@stripe/react-stripe-js/checkout";
import { useCart } from "@/lib/contexts/CartContext";
import { usePageBusy } from "@/lib/pageBusy";

// Stripe.js, loaded once (null without the publishable key)
const stripePromise = process.env.NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY
  ? loadStripe(process.env.NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY)
  : null;

// The checkout: our own page, built from Stripe's fields (Checkout
// Elements). The buyer gives their email and shipping address first; then
// the shipping options for that address show (set by our server,
// /api/checkout/shipping, from the country: the price by weight, pickup at
// the office when offered); then the payment and "Betala". For the cart,
// or a subscription (`planId`, from the subscribe page: its zone fixed, no
// shipping options). The session is made on the server (/api/checkout),
// which reads every price from Sanity
export default function CheckoutClient(props: {
  planId?: string;
  // Kept for the page's props: pickup is now one of the shipping options
  pickupAddress?: string | null;
}) {
  const { items } = useCart();
  // The cart is empty (and no subscription chosen): nothing here, said in the
  // page's hero (CheckoutEmpty)
  if (!props.planId && items.length === 0) return null;
  return (
    // A screen tall, its top below the navbar
    <div className="min-h-dvh pt-24 pb-6">
      <Checkout {...props} />
    </div>
  );
}

function Checkout({ planId }: { planId?: string }) {
  const t = useTranslations("Checkout");
  const locale = useLocale();
  const { items } = useCart();
  const [session, setSession] = useState<{
    clientSecret: string;
    dynamicShipping: boolean;
  } | null>(null);
  const [error, setError] = useState<string | null>(null);

  // Ready to start: a subscription, or a cart with something in it
  const ready = !!planId || items.length > 0;
  // Stripe's form there, every field of it. Until then the navbar's
  // "Laddar" stays (nothing to wait for: an empty cart, an error)
  const [formReady, setFormReady] = useState(false);
  usePageBusy(ready && !!stripePromise && !error && !formReady);

  useEffect(() => {
    if (!ready || !stripePromise) return;
    let cancelled = false;
    fetch("/api/checkout", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify(
        planId
          ? { planId, locale }
          : {
              locale,
              items: items.map((i) => ({
                id: i.id,
                quantity: i.quantity,
                ...(i.subscription ? { subscription: true } : {}),
              })),
            },
      ),
    })
      .then(async (res) => {
        const data = await res.json().catch(() => ({}));
        if (cancelled) return;
        if (!res.ok || !data.clientSecret) setError(data.error ?? t("error"));
        else
          setSession({
            clientSecret: data.clientSecret,
            dynamicShipping: !!data.dynamicShipping,
          });
      })
      .catch(() => !cancelled && setError(t("error")));
    return () => {
      cancelled = true;
    };
    // The cart's contents are fixed once the checkout is showing
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ready, planId, locale]);

  // Stripe's fields in the site's look: its colours (the theme's, read
  // from the page), square corners, a serif, bordered
  const appearance = useMemo<Appearance>(() => {
    const css =
      typeof window === "undefined"
        ? null
        : getComputedStyle(document.documentElement);
    const v = (name: string, fallback: string) =>
      css?.getPropertyValue(name).trim() || fallback;
    const fg = v("--foreground", "#330000");
    return {
      theme: "flat",
      variables: {
        colorPrimary: v("--primary", "#6f0000"),
        colorText: fg,
        colorBackground: "#ffffff",
        fontFamily: "Baskerville, 'Libre Baskerville', Georgia, serif",
        borderRadius: "0px",
      },
      // Every field with a 1px border in the text colour, as the email
      // field (thicker on focus)
      rules: {
        ".Input": { border: `1px solid ${fg}`, boxShadow: "none" },
        ".Input:focus": {
          border: `1px solid ${fg}`,
          boxShadow: `0 0 0 1px ${fg}`,
        },
        ".Input--invalid": { border: `1px solid ${v("--primary", "#6f0000")}` },
      },
    };
  }, []);

  if (!stripePromise)
    return (
      <p className="font-baskervilleNeoText text-2 tracking-normal">
        {t("notSetUp")}
      </p>
    );

  if (error)
    return (
      <p className="font-baskervilleNeoText text-2 tracking-normal">{error}</p>
    );
  if (!session)
    return (
      <p className="font-baskervilleNeoText text-2 tracking-normal text-neutral-500">
        {t("loading")}
      </p>
    );

  return (
    <CheckoutElementsProvider
      key={session.clientSecret}
      stripe={stripePromise}
      options={{
        clientSecret: session.clientSecret,
        elementsOptions: { appearance },
      }}
    >
      <CheckoutForm
        dynamicShipping={session.dynamicShipping}
        onReady={() => setFormReady(true)}
      />
    </CheckoutElementsProvider>
  );
}

// "1 234,00 kr"-style amounts as Stripe formats them for the session
function Amount({ value }: { value: { amount: string } }) {
  return <span className="tabular-nums">{value.amount}</span>;
}

// The form inside the provider: email, shipping address, shipping
// options, payment, the totals and "Betala"
function CheckoutForm({
  dynamicShipping,
  onReady,
}: {
  dynamicShipping: boolean;
  // Once Stripe's fields are all there (or won't be: an error)
  onReady: () => void;
}) {
  const t = useTranslations("Checkout");
  const result = useCheckoutElements();
  const [email, setEmail] = useState("");
  const [message, setMessage] = useState<string | null>(null);
  const [paying, setPaying] = useState(false);
  // The last address sent to the server (so the same one isn't sent twice)
  const sentAddress = useRef<string | null>(null);
  // Stripe's two parts of the form, as each is there
  const [addressReady, setAddressReady] = useState(false);
  const [paymentReady, setPaymentReady] = useState(false);
  const done = result.type === "error" || (addressReady && paymentReady);
  useEffect(() => {
    if (done) onReady();
    // Once
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [done]);

  if (result.type === "loading")
    return (
      <p className="font-baskervilleNeoText text-2 tracking-normal text-neutral-500">
        {t("loading")}
      </p>
    );
  if (result.type === "error")
    return (
      <p className="font-baskervilleNeoText text-2 tracking-normal">
        {result.error.message}
      </p>
    );
  const checkout = result.checkout;

  const heading = "font-baskervilleNeoText text-1 italic";
  const selectedOption = checkout.shipping?.shippingOption.id;

  return (
    <form
      className="flex flex-col gap-y-6 font-baskervilleNeoText text-1 lg:grid lg:grid-cols-3 lg:gap-x-6 lg:items-start"
      onSubmit={async (e) => {
        e.preventDefault();
        setMessage(null);
        setPaying(true);
        // Redirects to the return page when it goes through
        const res = await checkout.confirm();
        if (res.type === "error") setMessage(res.error.message);
        setPaying(false);
      }}
    >
      {/* Desktop, left (the page's cols 2–3): email, address, shipping */}
      <div className="flex flex-col gap-y-6 lg:col-span-2">
        {/* 1. Email */}
        <section className="flex flex-col gap-y-2">
          <h2 className={heading}>{t("contactTitle")}</h2>
          <label className="flex flex-col gap-y-2">
            <span>{t("email")}</span>
            <input
              type="email"
              required
              autoComplete="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              onBlur={async () => {
                if (!email) return;
                const res = await checkout.updateEmail(email);
                setMessage(res.type === "error" ? res.error.message : null);
              }}
              className="w-full border border-foreground bg-transparent px-3 py-2 outline-none focus-visible:ring-1 focus-visible:ring-foreground"
            />
          </label>
        </section>

        {/* 2. Shipping address: once complete, our server sets the shipping
          options for its country */}
        <section className="flex flex-col gap-y-2">
          <h2 className={heading}>{t("addressTitle")}</h2>
          <ShippingAddressElement
            onReady={() => setAddressReady(true)}
            onLoadError={() => setAddressReady(true)}
            onChange={async (event) => {
              if (!dynamicShipping || !event.complete) return;
              const key = JSON.stringify(event.value);
              if (key === sentAddress.current) return;
              sentAddress.current = key;
              const res = await checkout.runServerUpdate(async () => {
                const r = await fetch("/api/checkout/shipping", {
                  method: "POST",
                  headers: { "content-type": "application/json" },
                  body: JSON.stringify({
                    sessionId: checkout.id,
                    shippingDetails: {
                      name: event.value.name,
                      address: event.value.address,
                    },
                  }),
                });
                const data = await r.json().catch(() => ({}));
                if (data.type !== "success")
                  throw new Error(data.message ?? t("error"));
              });
              setMessage(res.type === "error" ? res.error.message : null);
            }}
          />
        </section>

        {/* 3. Shipping: the options for the address (none until it's given) */}
        {dynamicShipping && (
          <section className="flex flex-col gap-y-2">
            <h2 className={heading}>{t("shippingTitle")}</h2>
            {checkout.shippingOptions.length === 0 ? (
              <p className="text-neutral-500">{t("shippingAfterAddress")}</p>
            ) : (
              <ul className="flex flex-col gap-2 list-none">
                {checkout.shippingOptions.map((option) => (
                  <li key={option.id}>
                    <label className="flex cursor-pointer items-baseline gap-3">
                      <input
                        type="radio"
                        name="shipping"
                        checked={selectedOption === option.id}
                        onChange={async () => {
                          const res = await checkout.updateShippingOption(
                            option.id,
                          );
                          setMessage(
                            res.type === "error" ? res.error.message : null,
                          );
                        }}
                        className="accent-primary"
                      />
                      <span className="flex-1">{option.displayName}</span>
                      <Amount value={option} />
                    </label>
                  </li>
                ))}
              </ul>
            )}
          </section>
        )}
      </div>

      {/* Desktop, right (the page's col 4): payment, totals, "Betala" */}
      <div className="cart-yields flex flex-col gap-y-6 lg:col-start-3 lg:col-span-1">
        {/* 4. Payment */}
        <section className="flex flex-col gap-y-2">
          <h2 className={heading}>{t("paymentTitle")}</h2>
          <PaymentElement
            onReady={() => setPaymentReady(true)}
            onLoadError={() => setPaymentReady(true)}
          />
        </section>

        {/* The totals, and "Betala" */}
        <section className="flex flex-col gap-2 border-t border-foreground pt-3">
          <p className="flex justify-between">
            <span>{t("subtotal")}</span>
            <Amount value={checkout.total.subtotal} />
          </p>
          {checkout.shipping && (
            <p className="flex justify-between">
              <span>{t("shipping")}</span>
              <Amount value={checkout.total.shippingRate} />
            </p>
          )}
          <p className="flex justify-between">
            <span>{t("total")}</span>
            <Amount value={checkout.total.total} />
          </p>
        </section>
        {message && <p className="text-primary">{message}</p>}
        <button
          type="submit"
          disabled={!checkout.canConfirm || paying}
          className="h-10 w-full cursor-pointer bg-primary text-secondary transition-opacity hover:opacity-90 disabled:cursor-default disabled:opacity-50"
        >
          {paying ? t("paying") : t("pay")}
        </button>
      </div>
    </form>
  );
}
