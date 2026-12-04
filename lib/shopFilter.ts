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

// The shop's search and contributor filter, shared by the grid and the
// nav's submenu ("Sök" opens the search above the grid; "Filter →
// Medverkande" picks names, several at once)
type State = { searchOpen: boolean; query: string; chosen: string[] };
const INITIAL: State = { searchOpen: false, query: "", chosen: [] };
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
    // Closing the search empties it
    setSearchOpen: (searchOpen: boolean) =>
      set(searchOpen ? { searchOpen } : { searchOpen, query: "" }),
    setChosen: (chosen: string[]) => set({ chosen }),
    toggleContributor: (name: string) =>
      set({
        chosen: state.chosen.includes(name)
          ? state.chosen.filter((n) => n !== name)
          : [...state.chosen, name],
      }),
  };
}
