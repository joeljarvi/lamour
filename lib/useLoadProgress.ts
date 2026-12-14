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
const HOLD = 300;

// The page loading, as the navbar shows it on a full load of the home page
// (LLNav): `percent` 0–100, then `loading` false. While loading, the
// page's content is hidden and it can't scroll (html[data-loading]:
// globals.css). Not `active`: not loading at all
export function useLoadProgress(active: boolean) {
  const [loading, setLoading] = useState(() => {
    if (active && typeof window !== "undefined") pageLoading = true;
    return active;
  });
  const [percent, setPercent] = useState(0);

  useEffect(() => {
    if (!loading) return;
    const root = document.documentElement;
    root.setAttribute("data-loading", "");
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
        done = setTimeout(() => {
          setLoading(false);
          setPageLoading(false);
        }, HOLD);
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
      root.removeAttribute("data-loading");
    };
  }, [loading]);

  return { loading, percent };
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
