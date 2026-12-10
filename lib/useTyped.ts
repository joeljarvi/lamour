import { useEffect, useState } from "react";

// Between one letter and the next (ms)
const TYPE_SPEED = 130;

// The slow typewriter (the large titles: OverlayTitle; DiscountBanner): how
// many of a text's letters are typed out so far, one more every TYPE_SPEED,
// from `delay` (ms) after it's on the page; all of them at once for those who prefer reduced motion, or without a `delay`
export function useTyped(length: number, delay?: number) {
  const [count, setCount] = useState(0);
  useEffect(() => {
    if (delay == null || count >= length) return;
    const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const timer = setTimeout(
      () => setCount(still ? length : count + 1),
      still ? 0 : count === 0 ? delay : TYPE_SPEED,
    );
    return () => clearTimeout(timer);
  }, [count, length, delay]);
  return delay == null ? length : count;
}
