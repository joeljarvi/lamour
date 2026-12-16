"use client";

import { notFound } from "next/navigation";
import { useTranslations } from "next-intl";
import { bySeriesPart, useArticles } from "@/lib/contexts/ArticlesContext";
import ArticlesPageClient from "./ArticlesPageClient";
import Hero, { HERO_TEXT } from "./Hero";
import { ArticlesMenu } from "./ArticlesSubmenu";
import { articleTitle } from "@/lib/articleTitle";
import { Link, useRouter } from "@/i18n/navigation";

// A series' page: the same hero as an article's (Hero): its image, its title
// and its about text. Then its articles: on desktop the articles page's grid,
// on mobile their titles
export default function SeriesPageClient({ slug }: { slug: string }) {
  const { series, articles } = useArticles();
  const current = series.find((s) => s.slug.current === slug);
  const t = useTranslations("Article");
  const router = useRouter();
  if (!current) notFound();
  // Its paragraphs right under each other, without the empty lines between
  const text = (current.aboutText ?? current.description)
    ?.trim()
    .replace(/\s*\n\s*/g, "\n");
  // Its articles, oldest first
  const inSeries = articles
    .filter((a) => a.series?.slug.current === slug)
    .sort(bySeriesPart);

  return (
    // The menu's box: the whole page
    <div className="relative">
      {/* Desktop: the series' submenu, in the nav's vertical menu under
          "Artiklar" */}
      <ArticlesMenu pathname={`/articles/series/${slug}`} />
      <Hero pinned wideText title={current.title} image={current.coverImage}>
        {text && <p className={HERO_TEXT}>{text}</p>}
      </Hero>
      {/* Mobile only (on desktop the menu lists the parts): its articles'
          titles in the series' order, each to the article; below them how many
          parts, "Läs alla" (from the first) and "Slumpa" (a part at random) */}
      {inSeries.length > 0 && (
        <div className="flex flex-col gap-y-6 px-6 pt-20 pb-6 font-baskervilleNeoText text-2 lg:hidden">
          <ul className="flex flex-col list-none">
            {inSeries.map((a) => (
              <li key={a._id}>
                <Link
                  href={`/articles/${a.slug.current}`}
                  className="opacity-50 transition-opacity hover:opacity-100 underline-offset-4 hover:underline"
                >
                  {articleTitle(a.title)}
                </Link>
              </li>
            ))}
          </ul>
          <div className="flex flex-wrap items-baseline gap-x-3">
            <span>{t("partsCount", { count: inSeries.length })}</span>
            <Link
              href={`/articles/${inSeries[0].slug.current}`}
              className="underline underline-offset-4"
            >
              {t("readAll")}
            </Link>
            <button
              type="button"
              onClick={() => {
                const pick =
                  inSeries[Math.floor(Math.random() * inSeries.length)];
                router.push(`/articles/${pick.slug.current}`);
              }}
              className="cursor-pointer underline underline-offset-4"
            >
              {t("random")}
            </button>
          </div>
        </div>
      )}
      {/* The grid of its articles: desktop only (on mobile the list of
          titles is enough) */}
      <div className="hidden lg:block">
        <ArticlesPageClient seriesSlug={slug} />
      </div>
    </div>
  );
}
