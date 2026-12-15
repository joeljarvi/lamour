"use client";

import { useArticles } from "@/lib/contexts/ArticlesContext";

// Article colours by name, with light text on the dark one (full
// class names, so Tailwind generates them). The names are the choices of
// the article's Color field in Sanity
const TILE_COLORS = {
  red: "bg-red-600",
  purple: "bg-purple-950 text-background",
  green: "bg-green-300",
  yellow: "bg-yellow-50",
  pink: "bg-pink-300",
} as const;
const CYCLE = Object.values(TILE_COLORS);

// An article's colour: the one chosen in Sanity, or else, by its `index`
// in the articles list, the next in turn (the latest article first, then
// the grid). Also used by the article reader's top bar, hero and footer, so
// they match the article's tile
export function tileColor(index: number, color?: string) {
  return (
    TILE_COLORS[color as keyof typeof TILE_COLORS] ??
    CYCLE[index % CYCLE.length]
  );
}

// The colour of the tile of the article with this slug, by its position in
// the articles list (newest first, as on the articles page), for the
// article reader's top bar and footer; null if it isn't in the list
export function useArticleColor(slug: string) {
  const { articles } = useArticles();
  const index = articles.findIndex((a) => a.slug.current === slug);
  return index >= 0 ? tileColor(index, articles[index].color) : null;
}
