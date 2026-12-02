"use client";

import { notFound } from "next/navigation";
import { useTranslations } from "next-intl";
import { bySeriesPart, useArticles } from "@/lib/contexts/ArticlesContext";
import ArticlesPageClient from "./ArticlesPageClient";
import GridHero from "./GridHero";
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
    <>
      {/* The hero, as an article's (GridHero): "Serier" (to the articles
          page), the title and its about text below it, the image */}
      <GridHero
        title={current.title}
        // The title and its about text under the cover (cols 7–9), not in
        // a column of their own
        hideTitleCell
        // Desktop: at least the screen's height, the grid filling it (so the list
        // sits at its bottom)
        className="lg:min-h-screen lg:flex lg:flex-col"
        gridClassName="lg:flex-1 lg:gap-x-10! lg:grid-rows-[auto_1fr]! lg:pt-40!"
        // Mobile only: on desktop they're above the list
        belowImageAt="lg:hidden"
        belowImage={
          <div className="flex flex-col gap-10">
            <p className="italic">{current.title}</p>
            {text && <p className="hyphens-auto">{text}</p>}
          </div>
        }
        // Bottom left (cols 1–4, at the bottom of the cover's rows): its
        // articles' titles in the series' order, faded (full strength on
        // hover), each to the article; below them, 20px on, how many
        // parts, "Läs alla" (from the first) and "Slumpa" (a part at
        // random)
        rowThreeAt="lg:mt-0 lg:col-start-1 lg:col-span-4 lg:row-start-1 lg:row-span-full lg:flex lg:flex-col"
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
                  <p className="italic">{current.title}</p>
                  {text && <p className="hyphens-auto">{text}</p>}
                </div>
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
              </div>
              <div className="flex flex-wrap items-baseline gap-x-5">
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
        // The image in cols 8–9, at the top
        imageAt="lg:col-[8/span_2]! lg:row-start-1! lg:row-span-1!"
        image={current.coverImage}
        alt={current.title}
      />
      {/* The filters and the grid of its articles: desktop only (on
          mobile the hero's list of titles is enough) */}
      <div className="hidden lg:block">
        <ArticlesPageClient seriesSlug={slug} />
      </div>
    </>
  );
}
