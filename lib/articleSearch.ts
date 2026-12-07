"use client";

import { useSyncExternalStore } from "react";

// The articles page's search and filters, shared by the grid and the nav's
// submenu: the search (opened from "Sök", its input above the grid; the
// text typed narrows the grid) and the chosen series, author, category
// (one each; none: all)
export type ArticleFilters = {
  series?: string;
  author?: string;
  category?: string;
  year?: string;
};
type State = { open: boolean; query: string; filters: ArticleFilters };
let state: State = { open: false, query: "", filters: {} };
const SERVER: State = { open: false, query: "", filters: {} };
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
  const { open, query, filters } = useSyncExternalStore(
    subscribe,
    () => state,
    () => SERVER,
  );
  return {
    open,
    query,
    filters,
    setFilters: (
      next: ArticleFilters | ((f: ArticleFilters) => ArticleFilters),
    ) =>
      set({
        filters: typeof next === "function" ? next(state.filters) : next,
      }),
    setQuery: (query: string) => set({ query }),
    // Closing it empties it (the grid shows everything again)
    setOpen: (open: boolean) => set(open ? { open } : { open, query: "" }),
  };
}
