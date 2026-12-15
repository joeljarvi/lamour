import type { Locale } from "next-intl";
import { getTranslations, setRequestLocale } from "next-intl/server";
import CheckoutClient from "@/components/CheckoutClient";
import { client } from "@/lib/sanity/client";
import { shippingRatesQuery } from "@/lib/sanity/queries";
import type { ShippingRates } from "@/lib/shipping";

// The checkout page: the cart, or a subscription (?plan=<id>, from the
// subscribe page), paid in Stripe's form embedded here
export default async function CheckoutPage({
  params,
  searchParams,
}: {
  params: Promise<{ locale: string }>;
  searchParams: Promise<{ plan?: string }>;
}) {
  const { locale } = await params;
  setRequestLocale(locale as Locale);
  const { plan } = await searchParams;
  const [t, rates] = await Promise.all([
    getTranslations("Checkout"),
    // Whether pickup at the office is offered, and where
    client
      .withConfig({ useCdn: false })
      .fetch<ShippingRates | null>(shippingRatesQuery),
  ]);

  return (
    // 20px in all round (p-5); its top below the navbar (pt-24). Desktop:
    // the shop grid's 4 columns (40px in, 40px apart), the title and the
    // form in cols 2–4 (the form in two: cols 2–3 and 4)
    <section className="min-h-dvh w-full p-5 pt-24 lg:px-10 lg:grid lg:grid-cols-4 lg:gap-x-10 lg:items-start">
      <div className="flex w-full max-w-2xl flex-col gap-6 lg:max-w-none lg:col-start-2 lg:col-span-3">
        <h1 className="font-baskervilleNeoText text-2 lg:text-4 tracking-normal">{t("title")}</h1>
        <CheckoutClient
          planId={plan}
          pickupAddress={
            rates?.pickupEnabled ? (rates.pickupAddress?.trim() ?? "") : null
          }
        />
      </div>
    </section>
  );
}
