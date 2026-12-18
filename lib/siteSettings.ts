import { cache } from "react";
import type { PortableTextBlock } from "@portabletext/react";
import { getHeroPage } from "@/lib/heroPages";
import { headingFont } from "@/lib/headingFonts";
import { HEX_COLOR } from "@/lib/hexColor";
import { client } from "@/lib/sanity/client";
import { siteSettingsQuery } from "@/lib/sanity/queries";

// The pages with a hero (Hero)
type HeroPage = "about" | "subscribe" | "checkout";
export type HeroImage = {
  asset: { _ref: string };
  alt?: string;
  width: number;
  height: number;
};
type HeroSettings = {
  heading?: string;
  headingEn?: string;
  text?: string;
  textEn?: string;
  image?: HeroImage | null;
  // The page's own content below the hero (about, subscribe: PageBlocks)
  content?: PortableTextBlock[] | null;
  contentEn?: PortableTextBlock[] | null;
};

type Settings = {
  aboutHero?: HeroSettings | null;
  subscribeHero?: HeroSettings | null;
  checkoutHero?: HeroSettings | null;
  primaryColor?: string | null;
  news?: { hidden?: boolean; text?: string; textEn?: string } | null;
  headingFont?: string | null;
  articleHeading?: "on" | "off" | null;
};

// Site Settings in Sanity. Straight from Sanity, not its CDN, as Hero Pages
export const getSiteSettings = cache(async () => {
  const set = await client
    .withConfig({ useCdn: false })
    .fetch<Settings | null>(siteSettingsQuery)
    .catch(() => null);
  const color = set?.primaryColor?.trim();
  return {
    // Not set (or not a colour): the theme's own (globals.css)
    primaryColor: color && HEX_COLOR.test(color) ? color : undefined,
    news: set?.news ?? undefined,
    heroes: {
      about: set?.aboutHero,
      subscribe: set?.subscribeHero,
      checkout: set?.checkoutHero,
    },
    headingFont: headingFont(set?.headingFont),
    // The large title over an article's page: off unless turned on
    articleHeading: set?.articleHeading === "on",
  };
});

// "News": the large text over the home page, in the site's language. None
// written yet: the one the home page's hero had (Hero Pages)
export async function getNews(locale: string) {
  const { news } = await getSiteSettings();
  if (news?.hidden) return undefined;
  const text = (locale === "en" && news?.textEn?.trim()) || news?.text?.trim();
  if (text) return text;
  const { show, heroText } = await getHeroPage("shop", locale);
  return show ? heroText : undefined;
}

// A page's hero: its heading and text in the site's language (none written:
// undefined) and its image
export async function getHero(page: HeroPage, locale: string) {
  const hero = (await getSiteSettings()).heroes[page];
  return {
    heading:
      (locale === "en" && hero?.headingEn?.trim()) ||
      hero?.heading?.trim() ||
      undefined,
    text:
      (locale === "en" && hero?.textEn?.trim()) ||
      hero?.text?.trim() ||
      undefined,
    image: hero?.image?.asset ? hero.image : undefined,
    // Its content below the hero, if any
    content:
      (locale === "en" && hero?.contentEn?.length && hero.contentEn) ||
      (hero?.content?.length ? hero.content : undefined),
  };
}
