import type Lenis from "lenis";

// The page's smooth scrolling (Lenis) while it's on (desktop:
// SmoothScroll), null otherwise
let lenis: Lenis | null = null;

export function setSmoothScroll(instance: Lenis | null) {
  lenis = instance;
}

// Ends the scrolling still gliding, so it doesn't carry the page away from
// where it's about to be put
export function settleSmoothScroll() {
  lenis?.stop();
  lenis?.start();
}

// Moves the page by `by` pixels at once (its height has just changed as
// much, so nothing seems to move), a scroll under way gliding on from there
export function shiftScroll(by: number) {
  if (!lenis) {
    window.scrollTo(0, window.scrollY + by);
    return;
  }
  const gliding = lenis.isScrolling === "smooth";
  const target = lenis.targetScroll + by;
  lenis.resize();
  lenis.scrollTo(window.scrollY + by, { immediate: true, force: true });
  if (gliding) {
    const { lerp } = lenis.options;
    lenis.scrollTo(target, { programmatic: false, lerp });
  }
}
