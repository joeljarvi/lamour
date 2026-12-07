"use client";

import { Fragment, useEffect, useState } from "react";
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
import { Button } from "./ui/button";
import DrunkToggle from "@/components/DrunkToggle";
import ActiveFilters from "@/components/ActiveFilters";
import { Input, SEARCH_LOOK } from "./ui/input";
import { cn } from "@/lib/utils";
import { titleCase } from "@/lib/titleCase";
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

// Distinct values, sorted alphabetically in Swedish order
const unique = (values: (string | undefined)[]) =>
  [...new Set(values.filter((v): v is string => !!v))].sort((a, b) =>
    a.localeCompare(b, "sv"),
  );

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
  const t = useTranslations("Nav");
  const tFilter = useTranslations("Filter");

  // The chosen series and author (one each; none = all), the search text,
  // the sort, and which option list is open
  // The search: shared with the nav's submenu ("Sök" opens it, desktop)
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
  // The heading's sort: newest first (the default) or A–Ö, a click
  // switching
  const [sort, setSort] = useState<"latest" | "az">("latest");
  // How the covers show ("1 2 3"), as the shop's
  const [gridView, setGridView] = useState<CoverView>(2);
  // "Filtrera" open (its lists shown), and which list: authors, series
  // or categories (as the shop's Medverkande / Titel)
  const [filterOpen, setFilterOpen] = useState(false);
  const [listKind, setListKind] = useState<"author" | "series" | "category">(
    "author",
  );
  // Opened with ?filter=series (or author / category, e.g. from a
  // series' page): that list open from the start
  useEffect(() => {
    const kind = new URLSearchParams(window.location.search).get("filter");
    if (kind === "series" || kind === "author" || kind === "category") {
      // After hydration on purpose (the server doesn't see the query)
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setListKind(kind);
      setFilterOpen(true);
    }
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

  // The filter lists: each its "all" option and its options (value,
  // label)
  type ListKey = "series" | "category" | "author";
  type Option = {
    value: string;
    label: string;
  };
  const lists: Record<ListKey, { all: string; options: Option[] }> = {
    // Every series in Sanity
    series: {
      all: tFilter("allSeries"),
      options: series.map((s) => ({
        value: s.title,
        label: s.title,
      })),
    },
    category: {
      all: tFilter("allCategories"),
      options: CATEGORIES.map((c) => ({
        value: c,
        label: tFilter("categoryName", { category: c }),
      })),
    },
    author: {
      all: tFilter("allAuthors"),
      options: unique(articles.map((a) => a.author?.name)).map((name) => ({
        value: name,
        label: name,
      })),
    },
  };
  // The open list, narrowed by the search (the chosen one always kept)
  const q = query.trim().toLocaleLowerCase("sv");
  const open = filterOpen
    ? {
        key: listKind,
        ...lists[listKind],
        options: lists[listKind].options.filter(
          (o) =>
            !q ||
            filters[listKind] === o.value ||
            o.label.toLocaleLowerCase("sv").includes(q),
        ),
      }
    : null;
  // Choosing the chosen one again clears it; "Alla …" (undefined) clears
  const choose = (key: ListKey, value?: string) =>
    setFilters((f) => ({
      ...f,
      [key]: value === undefined || f[key] === value ? undefined : value,
    }));

  // Anything chosen, searched or sorted ("Alla artiklar" not in use)
  const anyFilter = Object.values(filters).some(Boolean) || query.trim() !== "";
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

  // The shop's button look: normal case, upright, italic on hover and
  // while pressed / open
  const BTN = cn(
    NAV_SIZE,
    "px-0 lg:px-0 normal-case lg:normal-case tracking-normal lg:tracking-normal not-italic hover:italic aria-pressed:italic aria-expanded:italic",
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
  const sortName = {
    latest: tFilter("recentlyAdded"),
    az: tFilter("az"),
  };

  return (
    <div className="min-h-dvh px-3">
      {/* id: the articles hero's "Artiklar ☟" scrolls here */}
      <section
        id="articles-grid"
        className={cn("pb-24", !seriesSlug && "mt-48")}
      >
        <div className="pt-3 flex flex-col gap-3">
          {/* One row, on the navbar's 12 columns (20px in, 12px apart) */}
          <div
            // A series' page: none. Desktop, the articles page: none (the
            // filters are in the nav's submenu; its "Sök" opens the search
            // below instead)
            className={`flex flex-row flex-wrap items-baseline gap-x-12 gap-y-3 -mx-3 px-5 lg:px-10 lg:pl-[calc(40px+(100%-16px)/4)] lg:grid lg:grid-cols-12 hidden`}
          >
            {/* "Artiklar" with the number shown raised, then the sort
                (italic; a click switches it) */}
            {/* Col 1: "Filter", a heading */}
            <h2 className="font-baskervilleNeoText text-1 lg:col-span-2">
              {tFilter("filterButton")}
            </h2>

            {/* Cols 3–6 (from under the navbar's pages): the filters
                ("Författare", "Serier", "Kategorier"; each list opening
                beside its button), "Rensa filter" while anything is chosen
                or searched; 24px apart */}
            <div
              id="filter"
              data-section="filter"
              className="z-40 flex min-w-0 flex-1 flex-col items-stretch h-auto pStyle normal-case lg:col-start-3 lg:col-span-4"
            >
              <div className="relative flex min-w-0 flex-row flex-wrap items-baseline gap-x-6 gap-y-3 h-auto w-full">
                {/* "Författare" (no "Serier" or "Kategorier": they're in
                    the nav's submenu) */}
                <span className="flex flex-wrap items-baseline gap-x-5">
                  {/* No "Kategorier": the categories are in the nav's
                      submenu */}
                  {([["author", tFilter("authors")]] as const).map(
                    ([kind, label]) => {
                      const shown = filterOpen && listKind === kind;
                      return (
                        <Fragment key={kind}>
                          <Button
                            variant="Link"
                            size="xs"
                            className={BTN}
                            aria-expanded={shown}
                            onClick={() => {
                              if (shown) setFilterOpen(false);
                              else {
                                setListKind(kind);
                                setFilterOpen(true);
                              }
                            }}
                          >
                            {label}
                          </Button>
                        </Fragment>
                      );
                    },
                  )}
                </span>
                {anyFilter && (
                  <Button
                    variant="Link"
                    size="xs"
                    className={BTN}
                    onClick={clearAll}
                  >
                    {tFilter("clearFilters")}
                  </Button>
                )}
                {/* While a list is open: "Stäng filter" (closes it) */}
                {filterOpen && (
                  <Button
                    variant="Link"
                    size="xs"
                    className={BTN}
                    onClick={() => setFilterOpen(false)}
                  >
                    {tFilter("closeFilter")}
                  </Button>
                )}
              </div>
            </div>

            {/* The search, in col 7 (titles, authors, series; narrows
                the open list); a cross on the right that empties it */}
            <>
              {/* "Drunk" (the drunk filter): col 10 on desktop; on mobile in the
                  row, in the search's place */}
              {/* Mobile only: on desktop in the nav, under the pages */}
              <DrunkToggle className="w-auto justify-self-start lg:hidden" />
              <div className="group relative hidden w-40 shrink min-w-0 -ml-2 lg:block lg:w-auto lg:col-start-7 lg:col-span-2 lg:row-start-1 lg:translate-y-px">
                <Input
                  type="search"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder={tFilter("searchPlaceholder")}
                  aria-label={tFilter("search")}
                  className={`peer ${SEARCH_LOOK} h-auto px-4 pr-9 ${NAV_SIZE} lg:pr-5 lg:leading-[1.35]`}
                />
                <button
                  type="button"
                  onClick={() => setQuery("")}
                  aria-label={tFilter("clearSearch")}
                  // Only while the search is in use: focused, or something typed
                  className="absolute right-3 lg:right-0 top-1/2 -translate-y-1/2 hidden peer-focus:flex peer-[:not(:placeholder-shown)]:flex size-4 cursor-pointer items-center justify-center text-primary hover:opacity-60"
                >
                  <CrossIcon />
                </button>
              </div>
            </>

            {/* Cols 9–12, on the right: the sort (italic; a click
                switches it), 24px on "1 2 3" (how the covers show; the
                chosen one italic) */}
            {/* Hidden for now (desktop too) */}
            <div className="hidden items-baseline justify-end gap-x-6 lg:col-start-9 lg:col-span-4">
              <button
                type="button"
                onClick={() => setSort(sort === "latest" ? "az" : "latest")}
                aria-label={`${tFilter("sortBy")}: ${sortName[sort]}`}
                className="cursor-pointer text-left italic transition-opacity hover:opacity-60 font-baskervilleNeoText text-1"
              >
                {sortName[sort]}
              </button>
              <div className="flex items-baseline gap-x-3">
                {([1, 2, 3] as const).map((view) => (
                  <Button
                    key={view}
                    variant="Link"
                    size="xs"
                    aria-pressed={gridView === view}
                    aria-label={`${tFilter("view")} ${view}`}
                    onClick={() => setGridView(view)}
                    className={BTN}
                  >
                    {view}
                  </Button>
                ))}
              </div>
            </div>
          </div>

          {/* The open list, below the filter row, as the shop's: a line
              along its top from col 1 to col 12 (20px in from the screen's
              sides), the options from col 3: "Alla …" (clears the choice),
              then each option (title case); the chosen one italic, the rest
              faded */}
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
          {open && (
            <div
              className={`-mx-3 px-5 lg:px-10 lg:pl-[calc(40px+(100%-16px)/4)] hidden`}
            >
              <div
                className={`border-y border-foreground lg:grid lg:grid-cols-12 ${seriesSlug ? "lg:gap-x-10" : "lg:gap-x-3"}`}
              >
                <div className="flex flex-wrap gap-x-3 gap-y-3 justify-start h-auto max-h-dvh overflow-y-auto scrollbar-none bg-background py-5 text-1 normal-case font-baskervilleNeoText [&_button]:font-baskervilleNeoText lg:col-start-3 lg:col-span-10">
                  {[undefined, ...open.options].map((option) => {
                    const on = filters[open.key] === option?.value;
                    return (
                      <Button
                        key={option?.value ?? "all"}
                        variant="Link"
                        size="linkSize"
                        aria-pressed={on}
                        onClick={() => choose(open.key, option?.value)}
                        className={`transition-opacity hover:opacity-100 text-1 ${on ? "italic" : "opacity-50"}`}
                      >
                        {option ? titleCase(option.label) : open.all}
                      </Button>
                    );
                  })}
                </div>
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
