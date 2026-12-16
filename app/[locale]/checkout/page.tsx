import type { Locale } from "next-intl";
import { getTranslations, setRequestLocale } from "next-intl/server";
import CheckoutClient from "@/components/CheckoutClient";
import CheckoutEmpty from "@/components/CheckoutEmpty";
import Hero, { HERO_TEXT } from "@/components/Hero";
import { client } from "@/lib/sanity/client";
import { shippingRatesQuery } from "@/lib/sanity/queries";
import type { ShippingRates } from "@/lib/shipping";
import { getHero } from "@/lib/siteSettings";

// The checkout page: the cart, or a subscription (?plan=<id>, from the
// subscribe page): its hero (Site Settings), as the about page's: the image,
// the heading ("Kassa" unless set) and its text, if any; below it, scrolling
// down, Stripe's form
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
  const [t, { heading, text, image }, rates] = await Promise.all([
    getTranslations("Checkout"),
    getHero("checkout", locale),
    // Whether pickup at the office is offered, and where
    client
      .withConfig({ useCdn: false })
      .fetch<ShippingRates | null>(shippingRatesQuery),
  ]);

  return (
    <>
      <Hero title={heading ?? t("title")} image={image} wideText>
        {text && <p className={HERO_TEXT}>{text}</p>}
        {!plan && <CheckoutEmpty />}
      </Hero>
      {/* 24px in all round, its top below the navbar. Desktop: 4 columns, 24px
          apart, the form in cols 2–4 (in two: cols 2–3 and 4), clear of the
          menu */}
      <section className="w-full px-6 lg:grid lg:grid-cols-4 lg:gap-x-6 lg:items-start">
        <div className="w-full max-w-2xl lg:max-w-none lg:col-start-2 lg:col-span-3">
          <CheckoutClient
            planId={plan}
            pickupAddress={
              rates?.pickupEnabled ? (rates.pickupAddress?.trim() ?? "") : null
            }
          />
        </div>
      </section>
    </>
  );
}
