"use client";

import { useEffect, useRef } from "react";
import { Link } from "@/i18n/navigation";
import { useTyped } from "@/lib/useTyped";
import type { HeadingFont } from "@/lib/headingFonts";
import { useHeadingFont } from "./HeadingFont";

// A piece of the title, with `href` a link
export type TitlePart = { text: string; href?: string };

// The large title's height at most, as a share of the screen's (75vh)
const TITLE_SHARE = 0.75;

// The large titles' text, in the site's primary colour (Site Settings in
// Sanity)
const LARGE_TITLE =
  "text-center text-balance text-[clamp(32px,10vw,128px)] leading-none text-primary";
// In the font chosen there too ("News heading font"); spaced out, the
// padding on the left evens out the tracking after the last letter
const FONT_LOOK: Record<HeadingFont, string> = {
  smallCaps:
    "font-baskervilleNeoText font-bold tracking-[0.2em] pl-[0.2em] [font-variant-caps:all-small-caps]",
  // The drunk filter's font (globals.css)
  drunk:
    "[font-family:'Baskerville_Drunk',var(--font-baskerville-neo-text)] font-normal tracking-[0.2em] pl-[0.2em] [font-variant-caps:all-small-caps]",
  // Blackletter: not in capitals, nor spaced out
  unifraktur: "[font-family:var(--font-unifraktur)] font-normal",
};

// A title typed in capitals, for the blackletter, unreadable in them:
// "ARIEL PINK" → "Ariel Pink"
const lowerCapitals = (text: string) =>
  text.replace(
    /(\p{Lu})([\p{Lu}'’´]+)/gu,
    (_, first, rest) => first + rest.toLocaleLowerCase("sv"),
  );

// The large title made smaller when it's too long for the screen: from its
// own size (its classes) down to the largest where all its lines fit in
// TITLE_SHARE of the screen's height and no word is wider than its box.
// With `keepSize`, on desktop: its own size as long as it fits in the whole
// screen, a word wider than its columns reaching out of them on both sides.
// Again when the window resizes and once the fonts load
function useFitTitle(
  ref: React.RefObject<HTMLElement | null>,
  title: string,
  keepSize: boolean,
) {
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const fit = () => {
      el.style.fontSize = "";
      el.style.marginInline = "";
      const keep = keepSize && window.matchMedia("(min-width: 1024px)").matches;
      if (keep) {
        // As wide as its widest word (at most the page's columns)
        const over = el.scrollWidth - el.clientWidth;
        const room = (el.parentElement?.clientWidth ?? 0) - 60;
        const out = Math.min(over, room - el.clientWidth);
        if (out > 0) el.style.marginInline = `${-Math.ceil(out / 2)}px`;
      }
      const share = keep ? 1 : TITLE_SHARE;
      const fits = () =>
        el.offsetHeight <= window.innerHeight * share &&
        el.scrollWidth <= el.clientWidth;
      if (fits()) return;
      let low = 12;
      let high = Math.floor(parseFloat(getComputedStyle(el).fontSize));
      while (low < high) {
        const mid = Math.ceil((low + high) / 2);
        el.style.fontSize = `${mid}px`;
        if (fits()) low = mid;
        else high = mid - 1;
      }
      el.style.fontSize = `${low}px`;
    };
    fit();
    document.fonts?.ready.then(fit);
    window.addEventListener("resize", fit);
    return () => window.removeEventListener("resize", fit);
  }, [ref, title, keepSize]);
}

// A large title over a page (an article's, the home page's), in the
// middle of its first screen, scrolling away with it: placed against the
// nearest positioned box, which starts at the page's top. Under the
// menu (z-90) unless `overMenu`; clicks pass through it (but for its links). 128px from 1280px
// up, smaller on narrower screens and when it's long (useFitTitle);
// desktop: columns 3–10 of the top bar's 12, where it wraps
export default function OverlayTitle({
  children,
  as: Tag = "p",
  typeAfter,
  onTyped,
  overMenu = false,
  keepSize = false,
  at,
  wide = false,
  top = false,
  "aria-hidden": ariaHidden,
}: {
  // The title, or its pieces (some of them links)
  children: string | TitlePart[];
  as?: "p" | "h1";
  // Typed out letter by letter, starting this long (ms) after the page
  // opens; not given: there at once
  typeAfter?: number;
  // Called once all of it is typed out
  onTyped?: () => void;
  // Over the menu (z-90), not under it; still below the cart (z-100).
  // Desktop only: the mobile menu fills the screen
  overMenu?: boolean;
  // Not made smaller on desktop while it fits in the screen (useFitTitle)
  keepSize?: boolean;
  // Its place and layer (and any background behind it), in place of the
  // default: against its positioned box's top, under or over the menu
  at?: string;
  // The title across all the columns (desktop: not just cols 3–10)
  wide?: boolean;
  // At the screen's top (20px down), not in its middle; still centred
  // across
  top?: boolean;
  "aria-hidden"?: boolean;
}) {
  const ref = useRef<HTMLHeadingElement>(null);
  const font = useHeadingFont();
  const given = typeof children === "string" ? [{ text: children }] : children;
  const parts: TitlePart[] =
    font === "unifraktur"
      ? given.map((part) => ({ ...part, text: lowerCapitals(part.text) }))
      : given;
  const title = parts.map(({ text }) => text).join("");
  useFitTitle(ref, title, keepSize);
  const typed = useTyped(title.length, typeAfter);
  const done = typeAfter != null && typed >= title.length;
  useEffect(() => {
    if (done) onTyped?.();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [done]);
  // A piece's letters, from its place in the title (`from`). The ones not
  // typed yet there but unseen, so the lines and the size are the finished
  // title's from the start. Two numbers with a dash ("22-23") are kept on
  // one line
  const letters = (part: string, from: number) =>
    part.split(/(\d+[-–]\d+)/).map((text, i, all) => {
      const start = from + all.slice(0, i).join("").length;
      const n = Math.max(0, typed - start);
      return (
        <span
          key={`${start}-${i}`}
          className={i % 2 === 1 ? "whitespace-nowrap" : ""}
        >
          {text.slice(0, n)}
          {n < text.length && (
            <span className="invisible">{text.slice(n)}</span>
          )}
        </span>
      );
    });
  return (
    <div
      aria-hidden={ariaHidden}
      // The page's last part to show (PageReveal); typed out, it has its own
      // time
      data-reveal-part={typeAfter == null ? "title" : undefined}
      className={`pointer-events-none ${at ?? `absolute inset-x-0 top-0 ${overMenu ? "z-85 lg:z-95" : "z-85"}`} grid min-h-dvh grid-cols-4 ${top ? "content-start items-start pt-5" : "items-center"} gap-x-3 px-5 lg:grid-cols-12 lg:pl-10`}
    >
      <Tag
        ref={ref}
        // Read out whole, also while it's being typed
        aria-label={typeAfter != null ? title : undefined}
        className={`col-span-4 min-w-0 ${wide ? "lg:col-span-12" : "lg:col-start-3 lg:col-span-8"} ${LARGE_TITLE} ${FONT_LOOK[font]}`}
      >
        {parts.map(({ text, href }, i) => {
          const start = parts
            .slice(0, i)
            .reduce((sum, part) => sum + part.text.length, 0);
          return href ? (
            <Link
              key={start}
              href={href}
              // An issue's page opens over the page (as from its cover)
              scroll={!href.startsWith("/shop/")}
              aria-label={text}
              className="pointer-events-auto transition-opacity hover:opacity-50"
            >
              {letters(text, start)}
            </Link>
          ) : (
            letters(text, start)
          );
        })}
      </Tag>
    </div>
  );
}
