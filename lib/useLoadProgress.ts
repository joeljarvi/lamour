"use client";

import { useEffect, useState, useSyncExternalStore } from "react";

// Whether the page is loading (shared: usePageLoaded). Set as the navbar
// renders, before the page's content does, so nothing below shows early
let pageLoading = false;
const listeners = new Set<() => void>();
function setPageLoading(on: boolean) {
  pageLoading = on;
  listeners.forEach((l) => l());
}

// The count from 0 to 100% starts once the navbar's first two items are
// there (ms), and takes at least this long (ms); it waits at 99% for the
// page to finish loading (window "load")
export const LOAD_ITEM_STAGGER = 600;
const COUNT_AT = 2 * LOAD_ITEM_STAGGER;
const COUNT = 2000;
// At 100%, a moment before the loading state ends (ms)
const HOLD = 500;
// Then the navbar's own words scramble in (ScrambleText: about half a
// second) and sit there a while, alone, before the page shows (ms)
const REVEAL = 1600;

// The page loading, as the navbar shows it on a full load of the home page
// (LLNav): `percent` 0–100, then `loading` false, then (REVEAL) `revealed`
// true. Until then the page's content is hidden and it can't scroll
// (html[data-loading]: globals.css). Not `active`: not loading at all
export function useLoadProgress(active: boolean) {
  const [loading, setLoading] = useState(() => {
    if (active && typeof window !== "undefined") pageLoading = true;
    return active;
  });
  const [revealed, setRevealed] = useState(!active);
  const [percent, setPercent] = useState(0);

  // The page hidden until revealed
  useEffect(() => {
    if (revealed) return;
    const root = document.documentElement;
    root.setAttribute("data-loading", "");
    return () => root.removeAttribute("data-loading");
  }, [revealed]);

  // The navbar's own words there: the page a while after
  useEffect(() => {
    if (loading || revealed) return;
    const timer = setTimeout(() => {
      setRevealed(true);
      setPageLoading(false);
    }, REVEAL);
    return () => clearTimeout(timer);
  }, [loading, revealed]);

  useEffect(() => {
    if (!loading) return;
    let pageLoaded = document.readyState === "complete";
    const onLoad = () => {
      pageLoaded = true;
    };
    window.addEventListener("load", onLoad);
    let frame = 0;
    let start = 0;
    let done: ReturnType<typeof setTimeout>;
    const tick = (now: number) => {
      start ||= now;
      const t = Math.min(1, (now - start) / COUNT);
      if (t >= 1 && pageLoaded) {
        setPercent(100);
        done = setTimeout(() => setLoading(false), HOLD);
        return;
      }
      setPercent(Math.min(Math.round((1 - Math.pow(1 - t, 3)) * 100), 99));
      frame = requestAnimationFrame(tick);
    };
    const delay = setTimeout(() => {
      frame = requestAnimationFrame(tick);
    }, COUNT_AT);
    return () => {
      clearTimeout(delay);
      clearTimeout(done);
      cancelAnimationFrame(frame);
      window.removeEventListener("load", onLoad);
    };
  }, [loading]);

  return { loading, revealed, percent };
}

// Whether the page has finished loading (not loading at all included);
// false on the server and while hydrating
export function usePageLoaded() {
  return useSyncExternalStore(
    (listener) => {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
    () => !pageLoading,
    () => false,
  );
}
