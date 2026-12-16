"use client";

import { useEffect, useEffectEvent } from "react";

const SCROLL_KEYS = [
  "ArrowDown",
  "ArrowUp",
  "PageDown",
  "PageUp",
  "Home",
  "End",
  " ",
];

// Calls `onScroll` as the reader scrolls the page themselves (wheel, touch or
// keys), not when a link in the menu jumps to its place in the text, nor when
// a list in the menu scrolls; only while `active`
export function useUserScroll(active: boolean, onScroll: () => void) {
  const scrolled = useEffectEvent(onScroll);
  useEffect(() => {
    if (!active) return;
    let last = -Infinity;
    const input = (e: Event) => {
      if (e instanceof KeyboardEvent && !SCROLL_KEYS.includes(e.key)) return;
      last = performance.now();
    };
    // (A window listener: lists' own scrolling doesn't reach it)
    const moved = () => {
      if (performance.now() - last < 300) scrolled();
    };
    const options = { passive: true, capture: true };
    window.addEventListener("wheel", input, options);
    window.addEventListener("touchmove", input, options);
    window.addEventListener("keydown", input, options);
    window.addEventListener("scroll", moved, { passive: true });
    return () => {
      window.removeEventListener("wheel", input, options);
      window.removeEventListener("touchmove", input, options);
      window.removeEventListener("keydown", input, options);
      window.removeEventListener("scroll", moved);
    };
  }, [active]);
}
