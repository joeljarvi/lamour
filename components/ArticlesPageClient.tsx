"use client";

import { useEffect } from "react";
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
import type { CoverView } from "./ShopCover";
import SeriesCover from "./SeriesCover";
import ActiveFilters from "@/components/ActiveFilters";
import { Input, SEARCH_LOOK } from "./ui/input";
import { cn } from "@/lib/utils";
import { CrossIcon, NAV_SIZE } from "./filterBarStyles";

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
// search) from col 3, "1 2 3" (how the covers show) in col 12; the open
// list below; then the covers, six a row (view 1) or three (2, 3). A series
// is one cover; a click shows its articles instead
// `seriesSlug`: on a series' page, only that series' articles (each its
// own cover, no "Serier" filter)
export default function ArticlesPageClient({
  seriesSlug,
}: {
  seriesSlug?: string;
} = {}) {
  const { articles: allArticles, series } = useArticles();
  // A series' parts; else every article, only those in the site's
  // language unless "Visa alla språk" (the nav's submenu) is checked
  const { matches } = useLanguageFilter();
  const articles = seriesSlug
    ? allArticles.filter((a) => a.series?.slug.current === seriesSlug)
    : allArticles.filter((a) => matches(a.language));
  const tFilter = useTranslations("Filter");

  // The search and the chosen series, author and category (one each;
  // none = all): shared with the nav's submenu ("Sök", "Författare")
  const {
    open: searchOpen,
    query,
    setQuery,
    setOpen: setSearchOpen,
    filters,
    setFilters,
  } = useArticleSearch();
  // The order: newest first (A–Ö not offered for now)
  const sort = "latest" as "latest" | "az";
  // How the covers show, as the shop's
  const gridView = 2 as CoverView;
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
  };
  // The filters in use, each with how to remove it: the search text, then
  // the chosen series, category and author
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

  // A cover: an article, or a series (a click shows its articles)
  const cover = (item: Item) =>
    item.kind === "article" ? (
      // Its place in the full list picks its colour, so it keeps it when
      // filtered or sorted
      <ArticleCover
        article={item.article}
        index={allArticles.indexOf(item.article)}
        view={gridView}
      />
    ) : (
      <SeriesCover
        series={item.series}
        count={item.articles.length}
        index={series.indexOf(item.series)}
        view={gridView}
      />
    );

  // The grid's columns: two on mobile; six (view 1) or four (2, 3)
  const COLS = cn(
    "grid-cols-2",
    // View 1: items lined up at their tops
    // Desktop: the first column left free (the nav's submenu is there),
    // every row starting in the second
    gridView === 1
      ? "lg:grid-cols-7 items-start lg:[&>li:nth-child(6n+1)]:col-start-2"
      : "lg:grid-cols-4 lg:[&>li:nth-child(3n+1)]:col-start-2",
  );

  return (
    <div className="min-h-dvh px-3">
      {/* id: the articles hero's "Artiklar ☟" scrolls here */}
      <section
        id="articles-grid"
        className={cn("pb-24", !seriesSlug && "mt-48")}
      >
        <div className="pt-3 flex flex-col gap-3">
          {/* Desktop, the articles page: the search, opened from the
              nav's submenu ("Sök"), from the grid's second column; a
              cross on its right empties it */}
          {!seriesSlug && searchOpen && (
            <div className="-mx-3 px-5 lg:px-10 lg:pl-[calc(40px+(100%-16px)/4)] pb-5">
              <div className="relative w-full lg:w-[calc((100%-80px)/3)]">
                <Input
                  type="search"
                  autoFocus
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Escape") setSearchOpen(false);
                  }}
                  placeholder={tFilter("searchPlaceholder")}
                  aria-label={tFilter("search")}
                  className={`peer ${SEARCH_LOOK} h-auto px-0 pr-6 ${NAV_SIZE} leading-[1.35]`}
                />
                <button
                  type="button"
                  onClick={() => setQuery("")}
                  aria-label={tFilter("clearSearch")}
                  className="absolute right-0 top-1/2 -translate-y-1/2 hidden peer-[:not(:placeholder-shown)]:flex size-4 cursor-pointer items-center justify-center text-primary hover:opacity-60"
                >
                  <CrossIcon />
                </button>
              </div>
            </div>
          )}
          {/* Desktop, the articles page, right above the grid: the
              filters in use and "Rensa filter" */}
          {!seriesSlug && (
            <ActiveFilters filters={activeFilters} onClear={clearAll} />
          )}
          {/* The covers: six a row (view 1) or three (2, 3), 20px apart and
              20px in, as the shop's */}
          <ul
            id="archive"
            data-section="archive"
            className={cn(
              "grid gap-x-5 gap-y-10 lg:gap-x-10 -mx-3 px-5 lg:px-10 list-none",
              COLS,
            )}
          >
            {items.map((item) => (
              <li key={itemKey(item)}>{cover(item)}</li>
            ))}
          </ul>
        </div>
      </section>
    </div>
  );
}
