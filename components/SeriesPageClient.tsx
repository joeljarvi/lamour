"use client";

import { notFound } from "next/navigation";
import { useTranslations } from "next-intl";
import { bySeriesPart, useArticles } from "@/lib/contexts/ArticlesContext";
import ArticlesPageClient from "./ArticlesPageClient";
import GridHero from "./GridHero";
import { ArticlesMenu } from "./ArticlesSubmenu";
import { articleTitle } from "@/lib/articleTitle";
import { Link, useRouter } from "@/i18n/navigation";

// A series' page: a hero as an article's (GridHero, on the 12 columns):
// "Serie", the series' image, its title, its about text below the title.
// Then the articles page's filters and grid, with only
// this series' articles
export default function SeriesPageClient({ slug }: { slug: string }) {
  const { series, articles } = useArticles();
  const current = series.find((s) => s.slug.current === slug);
  const t = useTranslations("Article");
  const router = useRouter();
  if (!current) notFound();
  const text = current.aboutText ?? current.description;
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
      {/* The hero, as an article's (GridHero): "Serier" (to the articles
          page), the title and its about text below it, the image */}
      <GridHero
        title={current.title}
        // The title and its about text under the cover (cols 7–9), not in
        // a column of their own
        hideTitleCell
        // Desktop, as an article's: the cover in cols 5–6, the title and
        // its about text under it (cols 5–8, left-aligned, 40px down); the hero
        // as tall as that
        className="lg:flex lg:flex-col"
        gridClassName="lg:flex-1 lg:gap-x-10! lg:grid-rows-[auto_1fr]! lg:pt-40!"
        belowImageAt="lg:col-start-5 lg:col-span-6 lg:row-start-2 lg:self-start lg:text-left"
        belowImage={
          <div className="flex flex-col gap-5 lg:gap-10">
            {/* text-1 on mobile, the title and its text, 20px apart */}
            <p className="text-1 lg:text-6">{current.title}</p>
            {text && <p className="hyphens-auto text-1 lg:text-4">{text}</p>}
          </div>
        }
        // Bottom left (cols 1–4, at the bottom of the cover's rows): its
        // articles' titles in the series' order, faded (full strength on
        // hover), each to the article; below them, 20px on, how many
        // parts, "Läs alla" (from the first) and "Slumpa" (a part at
        // random)
        // Mobile only (on desktop the navbar's menu lists the parts)
        rowThreeAt="lg:hidden"
        rowThree={
          inSeries.length > 0 && (
            // From the cover's top to the hero's bottom: the breadcrumb,
            // the list, the count and buttons at the bottom
            <div className="flex flex-col gap-y-10 lg:flex-1 lg:justify-between">
              {/* At the top: the breadcrumb, the list 40px below */}
              <div className="flex flex-col gap-y-10">
                {/* Desktop: the title and its about text, 40px apart (on
                    mobile they're under the cover) */}
                <div className="hidden lg:flex flex-col gap-10">
                  <p className="lg:text-6">{current.title}</p>
                  {text && <p className="hyphens-auto">{text}</p>}
                </div>
                <ul className="flex flex-col list-none text-1">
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
              </div>
              <div className="flex flex-wrap items-baseline gap-x-5 text-1">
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
          )
        }
        bigTitle={false}
        // The image in cols 5–6, at the top
        imageAt="lg:col-[5/span_2]! lg:row-start-1! lg:row-span-1!"
        image={current.coverImage}
        alt={current.title}
      />
      {/* The filters and the grid of its articles: desktop only (on
          mobile the hero's list of titles is enough) */}
      <div className="hidden lg:block">
        <ArticlesPageClient seriesSlug={slug} />
      </div>
    </div>
  );
}
