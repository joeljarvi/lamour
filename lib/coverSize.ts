"use client";

import { useSyncExternalStore } from "react";

// How large the covers in the grids and the heroes' images are: chosen in
// "Inställningar" (GridFilters), kept in this browser. The sizes themselves:
// globals.css (html[data-cover-size], set by CoverSize); none chosen: M
export const COVER_SIZES = ["s", "m", "l"] as const;
export type CoverSize = (typeof COVER_SIZES)[number];
const DEFAULT: CoverSize = "m";
const STORAGE_KEY = "coverSize";

let size: CoverSize | null = null;
const listeners = new Set<() => void>();

function read(): CoverSize {
  if (size) return size;
  let saved: string | null = null;
  try {
    saved = localStorage.getItem(STORAGE_KEY);
  } catch {}
  size = COVER_SIZES.find((s) => s === saved) ?? DEFAULT;
  return size;
}

export function setCoverSize(to: CoverSize) {
  size = to;
  try {
    localStorage.setItem(STORAGE_KEY, to);
  } catch {}
  listeners.forEach((l) => l());
}

export function useCoverSize() {
  return useSyncExternalStore(
    (listener) => {
      listeners.add(listener);
      return () => {
        listeners.delete(listener);
      };
    },
    read,
    () => DEFAULT,
  );
}

// A grid cover's `sizes` (next/image): its width on the screen
export const COVER_IMAGE_SIZES: Record<CoverSize, string> = {
  s: "(min-width: 1024px) 13vw, 33vw",
  m: "(min-width: 1024px) 17vw, 50vw",
  l: "(min-width: 1024px) 25vw, 100vw",
};
