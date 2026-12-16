"use client";

import { useTranslations } from "next-intl";
import { useTyped } from "@/lib/useTyped";

// The home page: a black strip along the screen's top, 32px tall, there from
// the start and staying as the page scrolls, over the first screen's top
// (PageHero: -mb-8, so it takes no room of its own). Under the logo (z-80)
// and the menu (z-90). Its text typed out slowly, as the hero's
export default function DiscountBanner() {
  const t = useTranslations("Home");
  const text = t("discount");
  const typed = useTyped(text.length, 300);
  return (
    <p
      aria-label={text}
      className="sticky top-0 z-79 -mb-8 flex h-8 shrink-0 items-center justify-center bg-black px-1 text-center whitespace-nowrap font-baskervilleNeoText text-1 text-background"
    >
      {/* The rest there but unseen, so the line stays in its place */}
      <span>
        {text.slice(0, typed)}
        <span className="invisible">{text.slice(typed)}</span>
      </span>
    </p>
  );
}

// The room for the bar the menu, the logo and "Korg" are in, at the top of
// the shop (48px on desktop, none on mobile). See-through, as the bar
// (LLNav)
export function ShopBarBackground() {
  return (
    <div
      aria-hidden
      className="hidden shrink-0 lg:block lg:h-12"
    />
  );
}
