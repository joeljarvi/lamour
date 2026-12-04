"use client";

import { useSyncExternalStore } from "react";
import { useLocale } from "next-intl";

// "Visa alla språk" (the home and articles pages' submenu): every issue
// and article, or only those in the site's language. Unset: yes on the
// Swedish site, no on the English one. Kept while the visitor moves
// around the site (not between visits)
let showAll: boolean | null = null;
const listeners = new Set<() => void>();
const subscribe = (listener: () => void) => {
  listeners.add(listener);
  return () => listeners.delete(listener);
};

export function useLanguageFilter() {
  const locale = useLocale();
  const chosen = useSyncExternalStore(
    subscribe,
    () => showAll,
    () => null,
  );
  const all = chosen ?? locale === "sv";
  return {
    showAll: all,
    setShowAll: (value: boolean) => {
      showAll = value;
      listeners.forEach((l) => l());
    },
    // Whether something in this language is shown (no language: Swedish)
    matches: (language?: string | null) =>
      all || (language ?? "sv") === locale,
  };
}
