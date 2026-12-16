"use client";

import { useSyncExternalStore } from "react";
import type { Issue } from "@/lib/contexts/IssuesContext";

// The issue's contributors: one name per line or comma in Sanity
export function contributorsOf(issue: Issue) {
  return (issue.contributors ?? "")
    .split(/[\n,]/)
    .map((name) => name.trim())
    .filter(Boolean);
}

// The shop's search and contributor filter, kept outside the page: the grid and the
// filters above it (GridFilters: the names, several at once)
type State = { query: string; chosen: string[] };
const INITIAL: State = { query: "", chosen: [] };
let state = INITIAL;
const listeners = new Set<() => void>();
const subscribe = (listener: () => void) => {
  listeners.add(listener);
  return () => listeners.delete(listener);
};
const set = (next: Partial<State>) => {
  state = { ...state, ...next };
  listeners.forEach((l) => l());
};

export function useShopFilter() {
  const current = useSyncExternalStore(
    subscribe,
    () => state,
    () => INITIAL,
  );
  return {
    ...current,
    setQuery: (query: string) => set({ query }),
    setChosen: (chosen: string[]) => set({ chosen }),
    toggleContributor: (name: string) =>
      set({
        chosen: state.chosen.includes(name)
          ? state.chosen.filter((n) => n !== name)
          : [...state.chosen, name],
      }),
  };
}
