"use client";

import { useEffect, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import OverlayTitle from "./OverlayTitle";
import { useHeroTitleParts } from "./PageHero";
import { usePageLoaded } from "@/lib/useLoadProgress";

// The home page's large title (Hero Pages: the shop's heroText), once the
// page has finished loading (the navbar's loading state: useLoadProgress),
// there at once (not typed out): fixed over the whole screen, all the
// columns wide, in its middle, on the page's background at 30% (fading in;
// what's under it showing through; clicks pass to it, but for the title's
// links). Over the navbar, which stays clickable under it. The page scrolled or
// clicked anywhere: it fades away, for good
export default function HomeTitle({ heroText }: { heroText?: string }) {
  const parts = useHeroTitleParts(heroText);
  const loaded = usePageLoaded();
  const [closed, setClosed] = useState(false);

  // Closed on the first scroll or click (anywhere) once it's there; the
  // click still goes on to what's under it (the menu, a cover…)
  useEffect(() => {
    if (!loaded || closed) return;
    const close = () => setClosed(true);
    window.addEventListener("scroll", close, { passive: true });
    document.addEventListener("pointerdown", close, true);
    return () => {
      window.removeEventListener("scroll", close);
      document.removeEventListener("pointerdown", close, true);
    };
  }, [loaded, closed]);

  const shown = loaded && !closed && parts.some(({ text }) => text.trim());
  return (
    <AnimatePresence>
      {shown && (
        <motion.div
          key="home-title"
          // Fixed over the screen, over the navbar (z-90) too, under the
          // cart (z-100). Clicks pass through it (the navbar still works
          // under it), closing it. Its own layer (its fade would otherwise
          // move the title under the page's)
          className="pointer-events-none fixed inset-0 z-95"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.5, ease: "easeOut" }}
        >
          <OverlayTitle
            as="h1"
            at="absolute inset-0 bg-background/30"
            wide
            keepSize
          >
            {parts}
          </OverlayTitle>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
