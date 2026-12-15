"use client";

import { useLayoutEffect, useRef } from "react";
import { usePathname } from "@/i18n/navigation";
import { usePageLoaded } from "@/lib/useLoadProgress";

// Time between the steps, and each step's fade (ms)
const STEP = 450;
const FADE = 600;

// Every page reveals itself in four steps: 1. the top bar ("Meny", the
// logo, "Korg"), 2. the menu, 3. the page's content (a grid of covers one
// at a time: useGridStagger), 4. the large title over it (the news, an
// article's heading), once the grid's first screen is there. Each part is
// marked data-reveal-part="mark" | "nav" | "content" | "title"; the page's
// step is html[data-reveal] (0: nothing yet, 1–4: up to that part), and the
// rule below hides the parts not yet reached, each fading in when its turn
// comes. On moving to another page it starts at once; on a full load of the
// home page it waits at the top bar while that counts the loading
// (useLoadProgress).
// A page with its own reveal (data-own-reveal: PageHero) has its content
// there from the start.
// Before this runs (the server's page) nothing is hidden. Its rule is
// added from here rather than globals.css so it's always served with it
const hidden = (part: string, until: number) =>
  Array.from(
    { length: until },
    (_, step) => `html[data-reveal="${step}"] [data-reveal-part="${part}"]`,
  );
const RULE = `[data-reveal-part] {
  transition: opacity ${FADE}ms ease;
}
${[
  ...hidden("mark", 1),
  ...hidden("nav", 2),
  ...hidden("content", 3),
  ...hidden("title", 4),
  // The grid's covers still coming in
  'html[data-grid-busy] [data-reveal-part="title"]',
].join(",\n")} {
  opacity: 0;
}
html[data-reveal] [data-reveal-part="content"]:has([data-own-reveal]) {
  opacity: 1;
  transition: none;
}`;

export default function PageReveal() {
  const pathname = usePathname();
  const loaded = usePageLoaded();
  // The page that's waiting at the top bar for its loading
  const waiting = useRef<string | null>(null);

  // Before the page is painted (layout effect), so a new page never shows
  // before its turn
  useLayoutEffect(() => {
    const root = document.documentElement;
    const reach = (step: number) =>
      root.setAttribute("data-reveal", String(step));
    if (!loaded) {
      waiting.current = pathname;
      reach(1);
      return;
    }
    // Loaded: on from the top bar, the menu at once
    const from = waiting.current === pathname ? 2 : 1;
    waiting.current = null;
    reach(from - 1);
    const timers = [1, 2, 3, 4]
      .filter((step) => step >= from)
      .map((step, i) => setTimeout(() => reach(step), i * STEP + 50));
    return () => timers.forEach(clearTimeout);
  }, [pathname, loaded]);

  return <style>{RULE}</style>;
}
