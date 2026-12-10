"use client";

import { useEffect, useLayoutEffect, useRef } from "react";
import { usePathname } from "next/navigation";
import { useLocale } from "next-intl";
import { getPathname } from "@/i18n/navigation";
import { GRID_ID, GRID_PATH, isGridPath } from "@/lib/gridPath";

// On the home page, right between its hero and the grid (nothing to see):
// the grid's own address, "/affar". Opened there (a link, or back from an
// issue's page), the page starts at the grid; scrolling down to the grid
// (or "Affären ☟") changes "/" to it, and back up to the hero to "/" again.
// In place of the address, not added to the history
// id: the menu's "Affären" scrolls here
export default function GridAddress() {
  const ref = useRef<HTMLDivElement>(null);
  const locale = useLocale();
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    const gridTop = () => el.getBoundingClientRect().top + window.scrollY;
    if (isGridPath(window.location.pathname))
      window.scrollTo({ top: gridTop(), behavior: "instant" });
    const onScroll = () => {
      const top = gridTop();
      // No hero: the page is the grid already
      if (top <= 0) return;
      // At the grid once it fills half the screen
      const atGrid = window.scrollY >= top - window.innerHeight / 2;
      if (atGrid === isGridPath(window.location.pathname)) return;
      const path = getPathname({ href: atGrid ? GRID_PATH : "/", locale });
      window.history.replaceState(null, "", path + window.location.search);
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, [locale]);
  // From the grid to "/" (the logo): up to the hero, as the page is the
  // same one and Next leaves it where it is. (Not on opening the page)
  const pathname = usePathname();
  const seen = useRef(pathname);
  useEffect(() => {
    if (seen.current === pathname) return;
    seen.current = pathname;
    const top = ref.current?.getBoundingClientRect().top ?? 0;
    if (!isGridPath(pathname) && top <= window.innerHeight / 2)
      window.scrollTo({ top: 0, behavior: "smooth" });
  }, [pathname]);
  return <div ref={ref} id={GRID_ID} aria-hidden />;
}
