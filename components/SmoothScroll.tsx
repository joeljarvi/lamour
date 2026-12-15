"use client";

import { useEffect } from "react";
import Lenis from "lenis";
import "lenis/dist/lenis.css";
import { usePathname } from "@/i18n/navigation";
import { setSmoothScroll, settleSmoothScroll } from "@/lib/smoothScroll";

// Smooth scrolling (Lenis) on the whole site. Desktop only (from 1024px, as
// the layouts), and not for those who prefer reduced motion. The boxes that
// scroll on their own (an issue's page, the cart, the menu's lists) too
export default function SmoothScroll() {
  const pathname = usePathname();
  const studio = pathname.startsWith("/studio");

  useEffect(() => {
    if (studio) return;
    const root = document.documentElement;
    const desktop = window.matchMedia(
      "(min-width: 1024px) and (prefers-reduced-motion: no-preference)",
    );
    let lenis: Lenis | null = null;
    const update = () => {
      if (desktop.matches === !!lenis) return;
      lenis?.destroy();
      lenis = desktop.matches
        ? new Lenis({
            autoRaf: true,
            allowNestedScroll: "smooth",
            // How much of the way is left behind each frame: the lower, the
            // longer the glide (Lenis's own: 0.1)
            lerp: 0.075,
            // Not while the page is held still (loading)
            prevent: () => root.hasAttribute("data-loading"),
          })
        : null;
      setSmoothScroll(lenis);
    };
    update();
    desktop.addEventListener("change", update);
    // A click may jump somewhere on the page, or leave it
    window.addEventListener("click", settleSmoothScroll, true);
    return () => {
      desktop.removeEventListener("change", update);
      window.removeEventListener("click", settleSmoothScroll, true);
      lenis?.destroy();
      setSmoothScroll(null);
    };
  }, [studio]);

  // Another page starts from its own place
  useEffect(() => settleSmoothScroll(), [pathname]);

  return null;
}
