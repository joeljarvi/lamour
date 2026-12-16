"use client";

import { useSyncExternalStore } from "react";

// The articles page's search and filters, kept outside the page:
// the search (GridFilters, above the grid) and the chosen series, author, category
// (one each; none: all)
export type ArticleFilters = {
  series?: string;
  author?: string;
  category?: string;
  year?: string;
};
type State = { query: string; filters: ArticleFilters };
let state: State = { query: "", filters: {} };
const SERVER: State = { query: "", filters: {} };
const listeners = new Set<() => void>();
const subscribe = (listener: () => void) => {
  listeners.add(listener);
  return () => listeners.delete(listener);
};
const set = (next: Partial<State>) => {
  state = { ...state, ...next };
  listeners.forEach((l) => l());
};

export function useArticleSearch() {
  const { query, filters } = useSyncExternalStore(
    subscribe,
    () => state,
    () => SERVER,
  );
  return {
    query,
    filters,
    setFilters: (
      next: ArticleFilters | ((f: ArticleFilters) => ArticleFilters),
    ) =>
      set({
        filters: typeof next === "function" ? next(state.filters) : next,
      }),
    setQuery: (query: string) => set({ query }),
  };
}
