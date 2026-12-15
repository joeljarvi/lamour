import ColorTheme from "@/components/ColorTheme";
import type { Locale } from "next-intl";
import { setRequestLocale } from "next-intl/server";
import ShopClient from "@/components/ShopClient";
import { ShopBarBackground } from "@/components/DiscountBanner";
import GridAddress from "@/components/GridAddress";
import HomeTitle from "@/components/HomeTitle";
import { getNews } from "@/lib/siteSettings";

export const revalidate = 3600;

// The shop is the home page
export default async function Home({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  setRequestLocale(locale as Locale);
  // "News" in Sanity (Site Settings)
  const news = await getNews(locale);

  return (
    <div className="theme-redwine relative flex flex-col mt-0  px-0 ">
      <ColorTheme name="redwine" />
      {/* The theme's light shade (secondary) at the top of the page,
          fading to transparent */}
      <div
        aria-hidden
        className="pointer-events-none absolute inset-x-0 hidden top-0 h-[50vh] bg-linear-to-b from-secondary to-transparent"
      />
      {/* The discount banner is hidden for now; to bring it back: render
          <DiscountBanner /> here, and put its height (2rem) back where
          "banner hidden" is noted (LLNav, PageHero, DiscountBanner) */}
      {/* The hero is off for now (the loader in its place); to bring it
          back: <PageHero page="shop" … /> with getHeroPage("shop", locale)
          (lib/heroPages), and give LLNav
          the home page's hero again (layout: heroes) */}
      {/* The news, large over the page once it has loaded */}
      {news && <HomeTitle text={news} />}
      <GridAddress />
      <ShopBarBackground />
      <ShopClient />
    </div>
  );
}
