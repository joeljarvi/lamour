"use client";

import { notFound } from "next/navigation";
import { useTranslations } from "next-intl";
import { bySeriesPart, useArticles } from "@/lib/contexts/ArticlesContext";
import ArticlesPageClient from "./ArticlesPageClient";
import GridHero from "./GridHero";
import { articleTitle } from "@/lib/articleTitle";
import { Link } from "@/i18n/navigation";

// A series' page: a hero as an article's (GridHero, on the 12 columns):
// "Serie", the series' image, its title, its about text below the title.
// Then the articles page's filters and grid, with only
// this series' articles
export default function SeriesPageClient({ slug }: { slug: string }) {
  const { series, articles } = useArticles();
  const current = series.find((s) => s.slug.current === slug);
  const tNav = useTranslations("Nav");
  const tFilter = useTranslations("Filter");
  const t = useTranslations("Article");
  if (!current) notFound();
  const text = current.aboutText ?? current.description;
  // Its articles, oldest first
  const inSeries = articles
    .filter((a) => a.series?.slug.current === slug)
    .sort(bySeriesPart);
  // Everyone who wrote in it, once each, A–Ö
  const authors = [
    ...new Map(
      articles
        .filter((a) => a.series?.slug.current === slug && a.author)
        .map((a) => [a.author!.slug.current, a.author!]),
    ).values(),
  ].sort((a, b) => a.name.localeCompare(b.name, "sv"));

  return (
    <>
      {/* The hero, as an article's (GridHero): "Serier" (to the articles
          page), the title and its about text below it, the image */}
      <GridHero
        // "Serier": back to the articles, the series list open
        label={
          <Link
            href="/articles?filter=series"
            className="underline-offset-4 hover:underline"
          >
            {tNav("series")}
          </Link>
        }
        title={current.title}
        // Under the title (col 3): its about text, 20px down
        note={text && <p className="hyphens-auto">{text}</p>}
        // Row 2: its articles' titles (col 3), in the series' order, one a
        // line, faded (50%, full strength on hover), each to the article;
        // "Läs alla" 80px (gap-y-20) below (to the first)
        rowThree={
          inSeries.length > 0 && (
            <div className="flex flex-col gap-y-20">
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
              {/* "Läs alla": from the first part on */}
              <Link
                href={`/articles/${inSeries[0].slug.current}`}
                className="self-start underline-offset-4 underline"
              >
                {t("readAll")}
              </Link>
            </div>
          )
        }
        // Col 11: "Författare" and its authors 20px below, one a line,
        // each to their page
        asideLabel={tFilter("authors")}
        aside={
          authors.length > 0 && (
            <ul className="flex flex-col list-none">
              {authors.map((a) => (
                <li key={a.slug.current}>
                  <Link
                    href={`/authors/${a.slug.current}`}
                    className="underline-offset-4 hover:underline"
                  >
                    {a.name}
                  </Link>
                </li>
              ))}
            </ul>
          )
        }
        // "Tillbaka till artiklar", below the authors
        close={
          <Link href="/articles" className="underline-offset-4 hover:underline">
            {t("backToArticles")}
          </Link>
        }
        bigTitle={false}
        // The image in cols 7–9
        imageAt="lg:col-start-7 lg:col-span-3"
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
