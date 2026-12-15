import { cache } from "react";
import { client } from "@/lib/sanity/client";
import { heroPagesQuery } from "@/lib/sanity/queries";
import {
  HERO_DEFAULTS,
  type HeroPageKey,
  type HeroPageSettings,
} from "@/lib/heroDefaults";

// The heroes as last set in Sanity (the document "heroPages": still there,
// but no longer edited in the Studio). Straight from Sanity, not its CDN (it can serve an
// old answer after publishing); once per page built
const fetchHeroPages = cache(() =>
  client
    .withConfig({ useCdn: false })
    .fetch<Partial<Record<HeroPageKey, HeroPageSettings | null>> | null>(
      heroPagesQuery,
    )
    .catch(() => null),
);

// A page's hero: whether it's shown, and its texts in the site's language.
// Not set in Sanity yet: the built-in one; once set, a text left empty there
// isn't shown
export async function getHeroPage(page: HeroPageKey, locale: string) {
  const set = (await fetchHeroPages())?.[page];
  const hero = set ?? HERO_DEFAULTS[page];
  const pick = (sv?: string, en?: string) =>
    (locale === "en" && en?.trim()) || sv?.trim() || undefined;
  return {
    show: hero.show ?? HERO_DEFAULTS[page].show ?? false,
    header: pick(hero.header, hero.headerEn),
    text: pick(hero.text, hero.textEn),
    heroText: pick(hero.heroText, hero.heroTextEn),
  };
}

// Which pages have their hero on (for the menu, which starts below it)
export async function getHeroesShown(locale: string) {
  const [shop, articles, subscribe] = await Promise.all(
    (["shop", "articles", "subscribe"] as const).map((p) =>
      getHeroPage(p, locale),
    ),
  );
  return {
    shop: shop.show,
    articles: articles.show,
    subscribe: subscribe.show,
  };
}
