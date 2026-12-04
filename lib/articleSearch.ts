"use client";

import { useSyncExternalStore } from "react";

// The articles page's search: opened from the nav's submenu ("Sök"), its
// input above the grid; the text typed narrows the grid
type State = { open: boolean; query: string };
let state: State = { open: false, query: "" };
const SERVER: State = { open: false, query: "" };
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
  const { open, query } = useSyncExternalStore(
    subscribe,
    () => state,
    () => SERVER,
  );
  return {
    open,
    query,
    setQuery: (query: string) => set({ query }),
    // Closing it empties it (the grid shows everything again)
    setOpen: (open: boolean) => set(open ? { open } : { open, query: "" }),
  };
}
