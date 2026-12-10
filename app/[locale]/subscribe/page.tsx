import type { Locale } from "next-intl";
import { setRequestLocale } from "next-intl/server";
import SubscriptionPlans from "@/components/SubscriptionPlans";
import { ShopBarBackground } from "@/components/DiscountBanner";
import PageHero from "@/components/PageHero";
import { getHeroPage } from "@/lib/heroPages";

export const revalidate = 3600;

// Subscribe: its hero, then the subscription plans
export default async function Subscribe({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  setRequestLocale(locale as Locale);
  // Hero Pages in Sanity (Subscribe page)
  const { show, ...hero } = await getHeroPage("subscribe", locale);
  return (
    <div className="relative flex flex-col">
      {show && (
        <>
          <PageHero page="subscribe" {...hero} />
          <ShopBarBackground />
        </>
      )}
      {/* The subscription plans, each leading to the checkout; clear of the
          menu's bar, as the articles page's grid */}
      <div className={`min-h-dvh pt-30 ${show ? "lg:pt-2" : "lg:pt-27"}`}>
        <SubscriptionPlans />
      </div>
    </div>
  );
}
