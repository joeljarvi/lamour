import type { Locale } from "next-intl";
import { getTranslations, setRequestLocale } from "next-intl/server";
import SubscriptionPlans from "@/components/SubscriptionPlans";
import { ShopBarBackground } from "@/components/DiscountBanner";
import Hero, { HERO_TEXT } from "@/components/Hero";
import { getHero } from "@/lib/siteSettings";
import PageBlocks from "@/components/PageBlocks";

export const revalidate = 3600;

// Subscribe: its hero (Site Settings): the image, the heading ("Prenumerera"
// unless set) and its text, if any; then its content, if any, and the
// subscription plans
export default async function Subscribe({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  setRequestLocale(locale as Locale);
  const t = await getTranslations("Nav");
  const { heading, text, image, content } = await getHero("subscribe", locale);
  return (
    <div className="relative flex flex-col">
      <Hero pinned wideText title={heading ?? t("subscribe")} image={image}>
        {text && <p className={HERO_TEXT}>{text}</p>}
      </Hero>
      <ShopBarBackground />
      {/* Its content (Site Settings: "Page content"), then the subscription
          plans, in the covers' grid */}
      <div className="relative min-h-dvh bg-background">
        {content && (
          <div className="pt-24 font-baskervilleNeoText text-4 lg:pt-64">
            <PageBlocks value={content} />
          </div>
        )}
        <SubscriptionPlans />
      </div>
    </div>
  );
}
