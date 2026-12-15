"use client";

import { useSyncExternalStore } from "react";
import { useLocale } from "next-intl";

// The issues' and articles' languages shown ("Språk" in the home and
// articles pages' submenu: Alla språk, Svenska, Engelska; one at a time).
// Unset: all on the Swedish site, English on the English one. Kept while
// the visitor moves around the site (not between visits)
export const LANGUAGES = ["sv", "en"] as const;
export type LanguageChoice = "all" | (typeof LANGUAGES)[number];

let chosen: LanguageChoice | null = null;
const listeners = new Set<() => void>();
const subscribe = (listener: () => void) => {
  listeners.add(listener);
  return () => listeners.delete(listener);
};

export function useLanguageFilter() {
  const locale = useLocale();
  const picked = useSyncExternalStore(
    subscribe,
    () => chosen,
    () => null,
  );
  const choice: LanguageChoice = picked ?? (locale === "sv" ? "all" : "en");
  return {
    choice,
    choose: (next: LanguageChoice) => {
      chosen = next;
      listeners.forEach((l) => l());
    },
    // Whether something in this language is shown (no language: Swedish;
    // one neither Swedish nor English: always)
    matches: (language?: string | null) => {
      const l = language ?? "sv";
      return (
        choice === "all" ||
        choice === l ||
        !(LANGUAGES as readonly string[]).includes(l)
      );
    },
  };
}
