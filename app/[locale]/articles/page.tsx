import ColorTheme from "@/components/ColorTheme";
import type { Locale } from "next-intl";
import { setRequestLocale } from "next-intl/server";
import ArticlesPageClient from "@/components/ArticlesPageClient";
import HomeHero from "@/components/HomeHero";
import { randomMediaImage } from "@/lib/randomMediaImage";
import { client } from "@/lib/sanity/client";
import { backgroundMediaQuery, heroTextsQuery } from "@/lib/sanity/queries";
import { toPlainText, type PortableTextBlock } from "@portabletext/react";
import { FALLBACK_TEXTS } from "@/components/HeroSection";

export const revalidate = 3600;

export default async function ArticlesPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  setRequestLocale(locale as Locale);
  // The hero: the image picked under Articles Hero Media in Sanity (a
  // video's poster in its place; a random Media Library image when none is
  // picked), and the articles text from Hero Texts (the built-in one when
  // that's empty)
  const [media, texts] = await Promise.all([
    client
      .fetch<{
        mediaType?: string;
        image?: { asset?: unknown };
        poster?: { asset?: unknown };
      } | null>(backgroundMediaQuery, { id: "articlesHeroMedia" })
      .catch(() => null),
    client
      .withConfig({ useCdn: false })
      .fetch<{ articles?: string | PortableTextBlock[] } | null>(heroTextsQuery)
      .catch(() => null),
  ]);
  const picked = media?.mediaType === "video" ? media.poster : media?.image;
  const heroImage = picked?.asset ? picked : await randomMediaImage("articles");
  const raw = texts?.articles;
  const heroText =
    (typeof raw === "string" ? raw : raw ? toPlainText(raw) : "").trim() ||
    FALLBACK_TEXTS.articles;

  return (
    <section className="theme-redwine relative flex flex-col w-full  ">
      <ColorTheme name="redwine" />
      <HomeHero
        // Hidden for now
        hidden
        image={heroImage}
        title={locale === "sv" ? "Artiklar" : "Articles"}
        text={heroText}
        // "Artiklar ☟": down to the articles' grid
        jump={{
          label: locale === "sv" ? "Artiklar" : "Articles",
          target: "articles-grid",
        }}
      />
      <ArticlesPageClient />
    </section>
  );
}
