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
      className="sticky top-0 z-79 -mb-8 flex h-8 shrink-0 items-center justify-center bg-black px-1 text-center whitespace-nowrap font-baskervilleNeoText text-1 text-background max-[359px]:text-[10px]"
    >
      {/* The rest there but unseen, so the line stays in its place */}
      <span>
        {text.slice(0, typed)}
        <span className="invisible">{text.slice(typed)}</span>
      </span>
    </p>
  );
}

// The background of the bar the menu, the logo and "Korg" are in, at the
// top of the shop, sticking to the screen's top (LLNav and PageHero place
// them there too; banner hidden: with it, top-8). Mobile: over the room
// above the grid, taking none of its own
export function ShopBarBackground() {
  return (
    <div
      aria-hidden
      className="sticky top-0 z-79 h-15 shrink-0 bg-background max-lg:-mb-15 lg:h-12"
    />
  );
}
