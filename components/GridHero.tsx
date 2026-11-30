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
  byline,
  image,
  alt,
}: {
  label: React.ReactNode;
  tag?: React.ReactNode;
  title: React.ReactNode;
  part?: React.ReactNode;
  partNav?: React.ReactNode;
  // Cols 10–11, from row 1: e.g. an article's series' titles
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
  byline?: React.ReactNode;
  image?: { asset?: unknown; alt?: string } | null;
  alt: string;
}) {
  // Mobile: four columns, every label in col 1, everything else in
  // cols 2–4, one under the other (in the order below)
  const CONTENT = "col-start-2 col-span-3";
  return (
    <div
      // The drunk filter moves its text too (DrunkFilter)
      data-drunk-display
      // Mobile: an article's (stacked; no navbar there) 20px from the top
      // (pt-5); a series' below the navbar (mt-40)
      className={`${stacked ? "mt-0" : "mt-40"} lg:min-h-[90vh] pt-5 [&_*]:[font-feature-settings:normal] grid grid-cols-4 gap-x-3 gap-y-5 px-5 pb-12 font-baskervilleNeoText text-1 bg-background text-foreground lg:grid-cols-12 lg:grid-rows-[minmax(--spacing(20),auto)_minmax(--spacing(20),auto)_auto_auto] lg:gap-y-10`}
    >
      {/* A ❦, then `label` ("Artiklar", "Serier") */}
      <p className="col-start-1 col-span-1 lg:col-span-2 lg:row-start-1">
        [{label}]
      </p>
      {/* The title (text-1, italic; the heading is the large one below the
          image), `note` 20px under it (a series' about text). Desktop:
          col 3, row 1 */}
      <div
        className={`${CONTENT} flex flex-col gap-10 lg:col-start-3 lg:row-start-1 ${stacked ? "lg:col-span-2" : "lg:col-span-3"}`}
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
      {!!image?.asset && (
        <div
          className={`${CONTENT} ${imageAt} self-start lg:row-start-1 lg:row-span-3`}
        >
          <Image
            src={urlFor(image).width(1200).url()}
            alt={image.alt ?? alt}
            width={1200}
            height={1600}
            sizes="(min-width: 1024px) 17vw, 75vw"
            className="block w-full h-auto"
            priority
          />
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
          className="hidden lg:block lg:col-start-10 lg:col-span-2 lg:row-start-1 lg:row-span-3"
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
        <div
          className={`${CONTENT} lg:col-start-3 lg:col-span-3 lg:row-start-2`}
        >
          {rowThree}
        </div>
      )}
      {/* `asideLabel` and `aside` (e.g. "Författare" and a series'
          authors). Mobile: the label in col 1, the rest in cols 2–4.
          Desktop: both in cols 11–12 from row 1, 20px apart */}
      {aside && (
        <div className="contents lg:flex lg:flex-col lg:gap-10 lg:col-start-11 lg:col-span-2 lg:row-start-1">
          {asideLabel && <p className="col-start-1 col-span-1">{asideLabel}</p>}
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
          className={`${CONTENT} justify-self-start lg:col-start-12 lg:col-span-1 lg:row-start-1`}
        >
          {close}
        </div>
      )}
      {/* The title again, large (text-6 on mobile, text-9 on desktop), in
          the Display face */}
      {bigTitle ? (
        <>
          {/* Mobile: fixed at the top of the screen, the full width (20px
              in), see-through; desktop: in row 4 of the grid */}
          <h1 className="fixed inset-x-0 top-0 z-70 w-full bg-transparent px-5 pt-5 pb-3 col-start-1 col-span-4 text-6 font-baskervilleNeoText lg:relative lg:inset-auto lg:z-10 lg:bg-transparent lg:p-0 lg:col-start-3 lg:col-span-8 lg:row-start-4 lg:text-9 text-center">
            {title}
          </h1>
          {/* Mobile: its place in the hero, kept (invisible) */}
          <p
            aria-hidden
            className="invisible -order-1 col-start-1 col-span-4 text-6 font-baskervilleNeoText text-center lg:hidden"
          >
            {title}
          </p>
        </>
      ) : (
        // No large title: the heading for screen readers only
        <h1 className="sr-only">{title}</h1>
      )}
    </div>
  );
}
