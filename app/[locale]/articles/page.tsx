import ColorTheme from "@/components/ColorTheme";
import type { Locale } from "next-intl";
import { setRequestLocale } from "next-intl/server";
import ArticlesPageClient from "@/components/ArticlesPageClient";
import { ShopBarBackground } from "@/components/DiscountBanner";
import PageHero from "@/components/PageHero";
import { getHeroPage } from "@/lib/heroPages";

export const revalidate = 3600;

export default async function ArticlesPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  setRequestLocale(locale as Locale);
  // Hero Pages in Sanity (Articles page)
  const { show, ...hero } = await getHeroPage("articles", locale);

  return (
    <section className="theme-redwine relative flex flex-col w-full  ">
      <ColorTheme name="redwine" />
      {show && (
        <>
          <PageHero page="articles" {...hero} />
          <ShopBarBackground />
        </>
      )}
      <ArticlesPageClient underHero={show} />
    </section>
  );
}
