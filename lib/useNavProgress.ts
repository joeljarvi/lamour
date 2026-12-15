"use client";

import { useEffect, useRef, useState } from "react";
import { GRID_PATH } from "@/lib/gridPath";
import type { NavPage } from "@/lib/sanity/pages";

// The main pages, as in the menu ("/" is the shop)
const MAIN_PAGES = ["/", "/articles", "/subscribe"];
const NONE: NavPage[] = [];

// The count to 100% takes at least this long (ms), so the navbar's words
// have time to scramble in and be read; a slow page has it creep towards
// 95% until it's there
const COUNT = 1200;
// At 100%, a moment before the words change back (ms)
const HOLD = 250;
// Given up on, if the page never comes (ms)
const GIVE_UP = 15000;

// The main page a click leads to (its path without the language), if any
function mainPageOf(e: MouseEvent, mainPages: string[]) {
  if (e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey)
    return null;
  const link = (e.target as Element | null)?.closest?.("a");
  if (!link?.href || link.target === "_blank" || link.download) return null;
  const url = new URL(link.href);
  if (url.origin !== window.location.origin) return null;
  const path = url.pathname.replace(/^\/(sv|en)(?=\/|$)/, "") || "/";
  const page = path === GRID_PATH ? "/" : path;
  return mainPages.includes(page) ? page : null;
}

// Going from one main page to another (`pages`: the CMS's, in the menu
// too), as the navbar shows it (LLNav):
// `loading` from the click on its link (or, without one, e.g. the browser's
// back, from the page's change) until the new page is there and `percent`
// has counted to 100. The page itself isn't hidden
export function useNavProgress(pathname: string, pages = NONE) {
  const [loading, setLoading] = useState(false);
  const [percent, setPercent] = useState(0);
  const path = useRef(pathname);
  const mainPages = useRef(MAIN_PAGES);
  const arrived = useRef(false);
  const running = useRef(false);
  const stop = useRef(() => {});
  const start = useRef(() => {});

  useEffect(() => {
    mainPages.current = [...MAIN_PAGES, ...pages.map((p) => p.href)];
  }, [pages]);

  useEffect(() => {
    let frame = 0;
    let done: ReturnType<typeof setTimeout>;
    stop.current = () => {
      cancelAnimationFrame(frame);
      clearTimeout(done);
      running.current = false;
      setLoading(false);
    };
    start.current = () => {
      cancelAnimationFrame(frame);
      clearTimeout(done);
      running.current = true;
      setPercent(0);
      setLoading(true);
      const began = performance.now();
      const tick = () => {
        const time = performance.now() - began;
        if (time > GIVE_UP) return stop.current();
        if (time >= COUNT && arrived.current) {
          setPercent(100);
          done = setTimeout(() => stop.current(), HOLD);
          return;
        }
        setPercent(Math.round(95 * (1 - Math.exp((-3 * time) / COUNT))));
        frame = requestAnimationFrame(tick);
      };
      frame = requestAnimationFrame(tick);
    };
    const onClick = (e: MouseEvent) => {
      const main = mainPages.current;
      const to = mainPageOf(e, main);
      if (!to || to === path.current || !main.includes(path.current)) return;
      arrived.current = false;
      start.current();
    };
    // Before the link's own click
    document.addEventListener("click", onClick, true);
    return () => {
      document.removeEventListener("click", onClick, true);
      cancelAnimationFrame(frame);
      clearTimeout(done);
    };
  }, []);

  useEffect(() => {
    const from = path.current;
    if (from === pathname) return;
    path.current = pathname;
    arrived.current = true;
    const main = [from, pathname].every((p) => mainPages.current.includes(p));
    if (main && !running.current) start.current();
    // Ended up somewhere else
    else if (!main && running.current) stop.current();
  }, [pathname]);

  return { loading, percent };
}
