import type { Locale } from "next-intl";
import { getTranslations, setRequestLocale } from "next-intl/server";
import SubscriptionPlans from "@/components/SubscriptionPlans";
import { ShopBarBackground } from "@/components/DiscountBanner";
import Hero from "@/components/Hero";
import { getHero } from "@/lib/siteSettings";

export const revalidate = 3600;

// Subscribe: its hero ("Prenumerera" unless set in Site Settings), then the
// subscription plans
export default async function Subscribe({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  setRequestLocale(locale as Locale);
  const t = await getTranslations("Nav");
  const { heading, image } = await getHero("subscribe", locale);
  return (
    <div className="relative flex flex-col">
      <Hero title={heading ?? t("subscribe")} image={image} />
      <ShopBarBackground />
      {/* The subscription plans, each leading to the checkout; clear of the
          menu's bar, as the articles page's grid */}
      <div className="min-h-dvh pt-20 lg:pt-2">
        <SubscriptionPlans />
      </div>
    </div>
  );
}
