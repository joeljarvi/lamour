"use client";

import { createContext, useContext } from "react";

export type Article = {
  _id: string;
  title: string;
  slug: { current: string };
  author?: { name: string; slug: { current: string } };
  issue?: { title: string; issueNumber: number };
  series?: { title: string; slug: { current: string } };
  // Its number in the series (1 = first), set in Sanity; unset: ordered
  // by its publish date
  seriesPart?: number;
  coverImage?: { asset: { _ref: string }; alt?: string };
  publishedAt?: string;
  bodyLength?: number;
  // The tile colour chosen in Sanity (red, purple, green, yellow, pink)
  color?: string;
  // Article, Interview or Poem (unset = Article)
  category?: "article" | "interview" | "poem";
  // The main text's language (unset: Swedish)
  language?: "sv" | "en" | "other";
};

export type Series = {
  _id: string;
  title: string;
  slug: { current: string };
  description?: string;
  aboutText?: string;
  coverImage?: { asset?: { _ref: string }; alt?: string };
};

type ArticlesContextType = {
  articles: Article[];
  series: Series[];
};

const ArticlesContext = createContext<ArticlesContextType>({
  articles: [],
  series: [],
});

export function ArticlesProvider({
  articles,
  series,
  children,
}: ArticlesContextType & { children: React.ReactNode }) {
  return (
    <ArticlesContext.Provider value={{ articles, series }}>
      {children}
    </ArticlesContext.Provider>
  );
}

export function useArticles() {
  return useContext(ArticlesContext);
}

// The next article in the series of the one with this slug: the first in
// the series published after it (the list is newest first); null if it's
// the last, or isn't in a series
// The previous (older) article in the same series as `currentSlug` (the
// list is newest first, so the nearest one after it), or null
// The parts before and after the one with this slug in its series, in
// the series' order (bySeriesPart); null at either end, or outside a series
function useSeriesNeighbours(currentSlug: string) {
  const { articles } = useArticles();
  const seriesSlug = articles.find((a) => a.slug.current === currentSlug)
    ?.series?.slug.current;
  if (!seriesSlug) return { prev: null, next: null };
  const parts = articles
    .filter((a) => a.series?.slug.current === seriesSlug)
    .sort(bySeriesPart);
  const i = parts.findIndex((a) => a.slug.current === currentSlug);
  return { prev: parts[i - 1] ?? null, next: parts[i + 1] ?? null };
}
export function usePrevInSeries(currentSlug: string) {
  return useSeriesNeighbours(currentSlug).prev;
}
export function useNextInSeries(currentSlug: string) {
  return useSeriesNeighbours(currentSlug).next;
}

// A series' order: by the part number set in Sanity (seriesPart), then by
// publish date, oldest first (articles without a number after those with
// one)
export function bySeriesPart(a: Article, b: Article) {
  const pa = a.seriesPart ?? Infinity;
  const pb = b.seriesPart ?? Infinity;
  if (pa !== pb) return pa - pb;
  return (a.publishedAt ?? "").localeCompare(b.publishedAt ?? "");
}
