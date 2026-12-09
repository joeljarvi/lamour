"use client";

import { useSyncExternalStore } from "react";
import { useLocale } from "next-intl";

// The issues' and articles' languages shown ("Språk" in the home and
// articles pages' submenu: Svenska, Engelska; several at once). Unset:
// both on the Swedish site, English only on the English one. Kept while
// the visitor moves around the site (not between visits)
export const LANGUAGES = ["sv", "en"] as const;
export type Language = (typeof LANGUAGES)[number];

let chosen: Language[] | null = null;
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
  const languages: Language[] =
    picked ?? (locale === "sv" ? [...LANGUAGES] : ["en"]);
  return {
    languages,
    // A language on or off (the last one can't be turned off: something
    // always shows)
    toggleLanguage: (language: Language) => {
      const on = languages.includes(language);
      if (on && languages.length === 1) return;
      chosen = on
        ? languages.filter((l) => l !== language)
        : [...languages, language];
      listeners.forEach((l) => l());
    },
    // Whether something in this language is shown (no language: Swedish;
    // one neither Swedish nor English: always)
    matches: (language?: string | null) => {
      const l = language ?? "sv";
      return (
        !(LANGUAGES as readonly string[]).includes(l) ||
        languages.includes(l as Language)
      );
    },
  };
}
