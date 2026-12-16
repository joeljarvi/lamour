"use client";

import { useEffect } from "react";
import { useGridStagger } from "@/lib/useGridStagger";
import { useLanguageFilter } from "@/lib/languageFilter";
import { useArticleSearch, type ArticleFilters } from "@/lib/articleSearch";
import { useTranslations } from "next-intl";
import {
  bySeriesPart,
  useArticles,
  type Article,
  type Series,
} from "@/lib/contexts/ArticlesContext";
import { articleTitle } from "@/lib/articleTitle";
import ArticleCover from "./ArticleCover";
import SeriesCover from "./SeriesCover";
import ActiveFilters from "@/components/ActiveFilters";
import { COVER_CELL, COVER_GRID } from "@/lib/coverStyles";
import GridFilters, { FilterBar } from "@/components/GridFilters";
import { cn } from "@/lib/utils";

// The selected value in each filter group (none = no filtering by it)
type Filters = ArticleFilters;

// The categories, in this order (an article without one is an Article)
const CATEGORIES = ["article", "interview", "poem"] as const;
const categoryOf = (a: Article) => a.category ?? "article";

const articleYear = (a: Article) => a.publishedAt?.slice(0, 4);

// An article shows if it matches every selected filter
function matchesFilters(a: Article, f: Filters) {
  return (
    (!f.series || a.series?.title === f.series) &&
    (!f.author || a.author?.name === f.author) &&
    (!f.category || categoryOf(a) === f.category) &&
    (!f.year || articleYear(a) === f.year)
  );
}

// Whether the search text appears in the article's title, author or series
// (ignoring case)
function matchesSearch(a: Article, query: string) {
  const q = query.trim().toLowerCase();
  if (!q) return true;
  return [articleTitle(a.title), a.author?.name, a.series?.title].some((text) =>
    text?.toLowerCase().includes(q),
  );
}

// A grid item's key
const itemKey = (
  it:
    | { kind: "article"; article: Article }
    | { kind: "series"; series: Series },
) => (it.kind === "article" ? it.article._id : `series-${it.series._id}`);

// The articles page, laid out as the shop (ShopClient): one row on the
// navbar's 12 columns, "Artiklar" with the count and the sort (cols 1–2),
// the filters ("Författare", "Serier", "Kategorier", "Rensa filter", the
// search) from col 3; the open list below; then the covers, three a row
// (two on mobile). A series
// is one cover; a click shows its articles instead
// `seriesSlug`: on a series' page, only that series' articles (each its
// own cover, no "Serier" filter)
export default function ArticlesPageClient({
  seriesSlug,
  underHero = false,
}: {
  seriesSlug?: string;
  // Below the page's hero and the bar's background: less room above it
  underHero?: boolean;
} = {}) {
  const gridRef = useGridStagger<HTMLUListElement>();
  const { articles: allArticles, series } = useArticles();
  // A series' parts; else every article, only those in the site's
  // language unless "Alla språk" (the nav's submenu) is chosen
  const language = useLanguageFilter();
  const articles = seriesSlug
    ? allArticles.filter((a) => a.series?.slug.current === seriesSlug)
    : allArticles.filter((a) => language.matches(a.language));
  const tFilter = useTranslations("Filter");

  // The search and the chosen series, author and category (one each;
  // none = all), kept while moving around the site (GridFilters)
  const {
    query,
    setQuery,
    filters,
    setFilters,
  } = useArticleSearch();
  // The order: newest first (A–Ö not offered for now)
  const sort = "latest" as "latest" | "az";
  useEffect(() => {
    // ?category=interview (e.g. from an article's navigation): filtered
    // by it
    const category = new URLSearchParams(window.location.search).get(
      "category",
    );
    if (CATEGORIES.some((c) => c === category))
      setFilters((f) => ({ ...f, category: category! }));
  }, []);

  const filtered = articles.filter(
    (a) => matchesFilters(a, filters) && matchesSearch(a, query),
  );
  // Newest first as they come, or A–Ö. A series' page: in its order, part
  // 1 first (bySeriesPart: its number in Sanity, else oldest first),
  // unless sorted A–Ö
  const visibleArticles =
    sort === "az"
      ? [...filtered].sort((a, b) =>
          articleTitle(a.title).localeCompare(articleTitle(b.title), "sv"),
        )
      : seriesSlug
        ? [...filtered].sort(bySeriesPart)
        : filtered;

  // The grid's items: each article outside a series on its own, and each
  // series once, as one cover holding its (shown) articles, at the place
  // of its first one. Sorted A–Ö, series by their title. With a series
  // chosen (its cover clicked, or picked under Serier), that series'
  // articles each on their own instead
  type Item =
    | { kind: "article"; article: Article }
    | { kind: "series"; series: Series; articles: Article[] };
  const items: Item[] = [];
  for (const article of visibleArticles) {
    const slug = article.series?.slug.current;
    if (!slug || filters.series || seriesSlug) {
      items.push({ kind: "article", article });
      continue;
    }
    const group = items.find(
      (it) => it.kind === "series" && it.series.slug.current === slug,
    );
    if (group?.kind === "series") group.articles.push(article);
    else
      items.push({
        kind: "series",
        // The full series document (with its cover), or what the article
        // knows of it
        series:
          series.find((s) => s.slug.current === slug) ??
          ({ _id: slug, ...article.series } as Series),
        articles: [article],
      });
  }
  if (sort === "az")
    items.sort((a, b) =>
      (a.kind === "series"
        ? a.series.title
        : articleTitle(a.article.title)
      ).localeCompare(
        b.kind === "series" ? b.series.title : articleTitle(b.article.title),
        "sv",
      ),
    );

  type ListKey = "series" | "category" | "author";
  // Choosing the chosen one again clears it; "Alla …" (undefined) clears
  const choose = (key: ListKey, value?: string) =>
    setFilters((f) => ({
      ...f,
      [key]: value === undefined || f[key] === value ? undefined : value,
    }));

  const clearAll = () => {
    setFilters({});
    setQuery("");
    language.reset();
  };
  // The filters in use, each with how to remove it: the search text,
  // the language, then the chosen series, category and author
  const activeFilters = [
    ...(query.trim()
      ? [
          {
            key: "query",
            label: `“${query.trim()}”`,
            remove: () => setQuery(""),
          },
        ]
      : []),
    ...(language.active
      ? [
          {
            key: "language",
            label:
              language.choice === "all"
                ? tFilter("allLanguagesOption")
                : tFilter("languageName", { language: language.choice }),
            remove: language.reset,
          },
        ]
      : []),
    ...(["series", "category", "author"] as const).flatMap((key) => {
      const value = filters[key];
      if (!value) return [];
      return [
        {
          key,
          label:
            key === "category"
              ? tFilter("categoryName", { category: value })
              : value,
          remove: () => choose(key, undefined),
        },
      ];
    }),
  ];

  // The authors of the articles, once each, A–Ö
  const authors = [
    ...new Set(articles.flatMap((a) => (a.author?.name ? [a.author.name] : []))),
  ].sort((a, b) => a.localeCompare(b, "sv"));

  // A cover: an article, or a series (a click shows its articles)
  const cover = (item: Item) =>
    item.kind === "article" ? (
      // Its place in the full list picks its colour, so it keeps it when
      // filtered or sorted
      <ArticleCover
        article={item.article}
        index={allArticles.indexOf(item.article)}
      />
    ) : (
      <SeriesCover
        series={item.series}
        count={item.articles.length}
        index={series.indexOf(item.series)}
      />
    );

  return (
    <div className="min-h-dvh px-3">
      {/* id: the articles hero's "Artiklar ☟" scrolls here */}
      <section
        id="articles-grid"
        // Its first row in the middle of the screen, as the shop's
        // (ShopClient)
        className={cn(
          "pb-24",
          !seriesSlug && (underHero ? "mt-30 lg:mt-8" : "mt-[calc(var(--first-row)-0.75rem)] lg:mt-[calc(var(--first-row)-3rem)]"),
        )}
      >
        <div className="pt-3 lg:pt-0 flex flex-col gap-3">
          {/* Right below the top bar (FilterBar): the search, the names and
                  the language, then the filters in use and "Rensa filter" */}
          {!seriesSlug && (
            <FilterBar>
              <GridFilters
                namesLabel={tFilter("authors")}
                names={authors}
                chosen={filters.author ? [filters.author] : []}
                onName={(name) => choose("author", name)}
                query={query}
                setQuery={setQuery}
              />
              <ActiveFilters filters={activeFilters} onClear={clearAll} />
            </FilterBar>
          )}
          {/* The covers (COVER_GRID), as the shop's */}
          <ul
            // One article at a time as the page reveals
            ref={gridRef}
            id="archive"
            data-section="archive"
            className={COVER_GRID}
          >
            {items.map((item) => (
              <li key={itemKey(item)} className={COVER_CELL}>{cover(item)}</li>
            ))}
          </ul>
        </div>
      </section>
    </div>
  );
}
