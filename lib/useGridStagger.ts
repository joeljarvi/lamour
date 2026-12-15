import { useLayoutEffect, useRef } from "react";

// Between one item and the next, and each one's fade (ms)
const STEP = 120;
const FADE = 400;

// Whether the page's content has had its turn to show (PageReveal's third
// step) and it isn't loading (useLoadProgress)
const revealed = () => {
  const root = document.documentElement;
  return (
    !root.hasAttribute("data-loading") &&
    Number(root.getAttribute("data-reveal") ?? 3) >= 3
  );
};

// A grid of covers (the list the ref is given to) showing one item at a
// time, left to right, row by row, as the page reveals; those further down
// as they're scrolled to. Only the items there from the start: the ones a
// filter or a search brings in are there at once. No stagger for those who
// prefer reduced motion
export function useGridStagger<T extends HTMLElement>() {
  const ref = useRef<T>(null);

  // Before the page is painted, so the items never show before their turn
  useLayoutEffect(() => {
    const grid = ref.current;
    if (!grid) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const items = Array.from(grid.children) as HTMLElement[];
    items.forEach((el) => (el.style.opacity = "0"));

    // Until the first screen's are there: the page's large title waits for
    // them (PageReveal)
    const root = document.documentElement;
    root.setAttribute("data-grid-busy", "");

    let timer: ReturnType<typeof setTimeout> | undefined;
    let frame = 0;
    // On screen, waiting for their turn
    const queue = new Set<HTMLElement>();
    const next = () => {
      timer = undefined;
      for (const el of items) {
        if (!queue.delete(el)) continue;
        observer.unobserve(el);
        const { top, bottom } = el.getBoundingClientRect();
        const seen = bottom > 0 && top < window.innerHeight;
        el.style.transition = seen ? `opacity ${FADE}ms ease` : "";
        el.style.opacity = "";
        // Scrolled past already: no one waits for it
        if (!seen) continue;
        timer = setTimeout(next, STEP);
        return;
      }
      root.removeAttribute("data-grid-busy");
    };
    const observer = new IntersectionObserver((entries) => {
      for (const { target, isIntersecting, boundingClientRect } of entries) {
        // (Those above the screen too: the page opened further down)
        const above =
          boundingClientRect.height > 0 && boundingClientRect.bottom <= 0;
        if (isIntersecting || above) queue.add(target as HTMLElement);
      }
      if (!timer) next();
    });

    // From when the page shows its content. Looked at from the next frame
    // but one: a page just opened has then set itself to be revealed anew
    const start = () => {
      if (!revealed()) return;
      attributes.disconnect();
      items.forEach((el) => observer.observe(el));
    };
    const attributes = new MutationObserver(start);
    frame = requestAnimationFrame(() => {
      frame = requestAnimationFrame(() => {
        attributes.observe(root, {
          attributeFilter: ["data-reveal", "data-loading"],
        });
        start();
      });
    });

    return () => {
      cancelAnimationFrame(frame);
      clearTimeout(timer);
      attributes.disconnect();
      observer.disconnect();
      root.removeAttribute("data-grid-busy");
      items.forEach((el) => {
        el.style.opacity = "";
        el.style.transition = "";
      });
    };
  }, []);

  return ref;
}
