"use client";

import Image from "next/image";
import { urlFor } from "@/lib/sanity/image";

// The hero of an article's and a series' page, on the navbar's 12 columns
// (20px in, 12px apart), 120px down, in text-1, rows h-20 (80px) tall:
//   row 1: `label` (col 1), the title (col 3), the image (cols 6–7, from
//          row 1 down, its own height), `tag` (cols 10–11), `close`
//          (col 12)
//   row 2: `byline` (col 3), `part` (col 10), `partNav` (cols 11–12)
//   and `aside` in col 11, from row 1
//   or in row 2: `rowThreeLabel` (col 1), `rowThree` (cols 3–5)
//   below: the title again, large (text-9), unless `bigTitle` is false
// Anything left out leaves its place empty. Mobile: four columns, the
// labels (`label`, `rowThreeLabel`) in col 1, the rest in cols 2–4
export default function GridHero({
  label,
  tag,
  title,
  part,
  partNav,
  seriesList,
  stacked = false,
  close,
  aside,
  asideLabel,
  bigTitle = true,
  imageAt = "lg:col-start-6 lg:col-span-2",
  note,
  rowThreeLabel,
  rowThree,
  rowThreeAt = "lg:mt-10 lg:col-start-3 lg:col-span-3 lg:row-start-2",
  belowImage,
  belowImageAt,
  hideTitleCell = false,
  titleCellAt,
  seriesListAt = "lg:col-start-9 lg:col-span-3 lg:row-start-1 lg:row-span-3",
  byline,
  image,
  alt,
  className,
  extra,
  gridClassName,
}: {
  label?: React.ReactNode;
  tag?: React.ReactNode;
  title: React.ReactNode;
  part?: React.ReactNode;
  partNav?: React.ReactNode;
  // Cols 9–11, from row 1: e.g. an article's series' titles
  seriesList?: React.ReactNode;
  // Col 3 as a stack (an article's): `tag`, the title and `byline`, 20px
  // apart, in row 1; `seriesList` in cols 10–11
  stacked?: boolean;
  close?: React.ReactNode;
  // Cols 11–12, from row 1: e.g. "Författare" (`asideLabel`) and a
  // series' authors
  asideLabel?: React.ReactNode;
  aside?: React.ReactNode;
  // The large title (default on)
  bigTitle?: boolean;
  // The image's columns on desktop (default cols 6–7; lg: classes)
  imageAt?: string;
  // Under the small title (col 3), 20px down
  note?: React.ReactNode;
  // Row 2: a label (col 1) and what it heads (cols 3–5, in place of
  // `byline`), e.g. "Innehåll" and a series' articles
  rowThreeLabel?: React.ReactNode;
  rowThree?: React.ReactNode;
  // Where `rowThree` sits on desktop (default cols 3–5, row 2)
  rowThreeAt?: string;
  // Under the image, in its column (e.g. a series' title and text); with
  // `belowImageAt`, a grid item of its own placed there on desktop
  belowImage?: React.ReactNode;
  belowImageAt?: string;
  // Leave out the title's own cell (col 3), e.g. when `belowImage` has it
  hideTitleCell?: boolean;
  // Where the title's cell sits on desktop (default col 1, row 1)
  titleCellAt?: string;
  // Where `seriesList` sits on desktop (default cols 9–11, from row 1)
  seriesListAt?: string;
  byline?: React.ReactNode;
  image?: { asset?: unknown; alt?: string } | null;
  alt: string;
  // Added to the hero's outer box (e.g. pb-40)
  className?: string;
  // Laid over the hero (positioned against its outer box)
  extra?: React.ReactNode;
  // Added to the grid itself (e.g. dropping its row heights and padding)
  gridClassName?: string;
}) {
  // Mobile: four columns, every label in col 1, everything else in
  // cols 2–4, one under the other (in the order below)
  const CONTENT = "col-start-2 col-span-3";
  return (
    // The hero (the mobile title sticks within it, up to its bottom)
    // On the page's background, its content 160px down (pt-40;
    // an article's only on desktop, below the navbar)
    <div
      className={`relative bg-background ${stacked ? "h-[calc(100dvh-20px)] overflow-hidden" : "h-auto pt-15 lg:pt-0"} ${className ?? ""}`}
    >
      {/* Mobile, an article's: the large title at the top, sticking at the
          top of the screen while the hero scrolls by (stopping at its
          bottom), cols 1–4, centred, see-through; 80px down, 60px above the
          rest (with its 20px top padding: 80px) */}
      <div
        // The drunk filter moves its text too (DrunkFilter)
        data-drunk-display
        // Mobile: an article's (stacked; no navbar there): the image first
        // (cols 1–3), the texts below it (from col 1), the large title
        // last
        className={`${stacked ? "" : "h-auto"} pt-5 [&_*]:[font-feature-settings:normal] grid content-start lg:content-normal grid-cols-4 gap-x-3 gap-y-10 px-5 lg:px-10 lg:py-10 pb-10 font-baskervilleNeoText text-1 text-foreground lg:grid-cols-12 lg:grid-rows-[minmax(--spacing(20),auto)_minmax(--spacing(20),auto)_auto_auto] lg:gap-y-10 ${gridClassName ?? ""}`}
      >
        {/* "[label]" ("[Artiklar]"), when there is one */}
        {label && (
          <p className="col-start-1 col-span-1 lg:col-span-2 lg:row-start-1">
            [{label}]
          </p>
        )}
        {/* The title (text-1, italic; the heading is the large one below the
          image), `note` 20px under it (a series' about text). Desktop:
          col 3, row 1 */}
        {!hideTitleCell && (
          <div
            className={`${stacked ? "col-start-1 col-span-4" : CONTENT} flex flex-col ${titleCellAt ?? `lg:col-start-1 lg:row-start-1 ${stacked ? "lg:col-span-2" : "lg:col-span-3"}`} ${stacked ? "gap-10" : "gap-5"}`}
          >
            {/* Stacked (an article): `tag`, the title, `byline`, 20px apart */}
            {/* Stacked: `tag` (the series) 8px above the title */}
            <div className="flex flex-col gap-y-0">
              {stacked && tag && <p>{tag}</p>}
              <p className="italic">{title}</p>
            </div>
            {note}
            {stacked && byline && <div>{byline}</div>}
          </div>
        )}
        {/* An article's large title: hidden (for screen readers only), below the image
            and the texts, 40px on (desktop: laid over the hero, below) */}
        {bigTitle && stacked && <h1 className="sr-only">{title}</h1>}
        {!!image?.asset && (
          <div
            // Mobile: an article's in cols 2–4 below its text; a series'
            // first, in cols 1–3, its title and text below
            className={`-order-1 col-start-1 ${stacked ? "col-span-2 mb-5" : "col-span-3 mb-10"} lg:mb-0 lg:order-none ${imageAt} self-start lg:row-start-2 lg:row-span-3 lg:col-span-1`}
          >
            <Image
              src={urlFor(image).width(1200).url()}
              alt={image.alt ?? alt}
              width={1200}
              height={1600}
              sizes="(min-width: 1024px) 17vw, 75vw"
              // An article's with a 1px border
              className={`block w-full h-auto ${stacked ? "border border-foreground" : ""}`}
              priority
            />
            {belowImage && !belowImageAt && (
              <div className="mt-5">{belowImage}</div>
            )}
          </div>
        )}
        {/* `belowImage` as its own item (mobile: right after the image,
            the full width) */}
        {belowImage && belowImageAt && (
          <div
            className={`-order-1 col-start-1 col-span-4 mb-10 lg:mb-0 lg:order-none ${belowImageAt}`}
          >
            {belowImage}
          </div>
        )}
        {/* Col 3, row 2: `byline` (the author; with the title when stacked) */}
        {!stacked && byline && (
          <div
            className={`${CONTENT} lg:col-start-3 lg:col-span-3 lg:row-start-2`}
          >
            {byline}
          </div>
        )}
        {/* Cols 10–11, from row 1: `seriesList` (an article's series'
          titles) */}
        {seriesList && (
          <div
            // Desktop only (on mobile the article shows it after its text)
            className={`hidden lg:block ${seriesListAt}`}
          >
            {seriesList}
          </div>
        )}
        {/* Not stacked: `tag` in col 10, `part` below it */}
        {!stacked && tag && (
          <p
            className={`${CONTENT} lg:col-start-10 lg:col-span-2 lg:row-start-1`}
          >
            {tag}
          </p>
        )}
        {part && (
          <p
            className={`${CONTENT} lg:col-start-10 lg:col-span-1 lg:row-start-2`}
          >
            {part}
          </p>
        )}
        {/* Desktop: cols 11–12, previous / next part */}
        {partNav && (
          <div
            className={`${CONTENT} lg:col-start-11 lg:col-span-2 lg:row-start-2`}
          >
            {partNav}
          </div>
        )}
        {rowThreeLabel && (
          <p className="col-start-1 col-span-1 lg:col-span-2 lg:row-start-2">
            {rowThreeLabel}
          </p>
        )}
        {rowThree && (
          <div className={`${CONTENT} mt-20 ${rowThreeAt}`}>{rowThree}</div>
        )}
        {/* `asideLabel` and `aside` (e.g. "Författare" and a series'
          authors). Mobile: the label in col 1, the rest in cols 2–4.
          Desktop: both in cols 11–12 from row 1, 20px apart */}
        {aside && (
          <div className="contents lg:flex lg:flex-col lg:gap-10 lg:col-start-11 lg:col-span-2 lg:row-start-1">
            {asideLabel && (
              <p className="col-start-1 col-span-1">{asideLabel}</p>
            )}
            <div className={CONTENT}>{aside}</div>
            {/* With an aside, close goes below it (desktop: under the list,
              20px down; mobile: last, col 2) */}
            {close && (
              <div className={`${CONTENT} justify-self-start`}>{close}</div>
            )}
          </div>
        )}
        {/* Last on mobile (col 2). Desktop: col 12, at its left edge:
          `close` ("Stäng"); with an aside, it's in that instead */}
        {close && !aside && (
          <div
            className={`${CONTENT} justify-self-start lg:col-start-11 lg:col-span-2 lg:row-start-1`}
          >
            {close}
          </div>
        )}
        {/* The title again, large (text-6 on mobile, text-9 on desktop), in
          the Display face */}
        {bigTitle ? (
          // Not stacked: the large title in row 4. Stacked (an article): on
          // mobile above the grid, on desktop over it (below), both sticking
          !stacked && (
            <h1 className="relative z-10 col-start-1 col-span-4 text-6 font-baskervilleNeoText text-center lg:col-start-3 lg:col-span-8 lg:row-start-4 lg:text-9">
              {title}
            </h1>
          )
        ) : (
          // No large title: the heading for screen readers only
          <h1 className="sr-only">{title}</h1>
        )}
      </div>
      {/* `extra`: anything laid over the hero (e.g. HomeHero's "Affär ☟") */}
      {extra}
    </div>
  );
}
