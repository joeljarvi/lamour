"use client";

import Image from "next/image";
import { urlFor } from "@/lib/sanity/image";

// The hero of the home, articles and subscribe pages (HomeHero), an
// article's (ArticleReader) and a series' (SeriesPageClient): on the
// navbar's 12 columns (4 on mobile), in text-6:
//   - the title with `note` under it, or, `stacked` (an
//     article's), `tag`, the title and `byline` together
//   - the image (`imageAt`), and `belowImage` under it or in a place of
//     its own (`belowImageAt`)
//   - `byline` (not stacked), `rowThree`
//   - the title again, large (text-9 on desktop), unless `bigTitle` is off
// The callers place most of it on desktop (the *At props, lg: classes)
export default function GridHero({
  title,
  tag,
  byline,
  note,
  stacked = false,
  bigTitle = true,
  image,
  alt,
  imageAt = "lg:col-start-6 lg:col-span-2",
  belowImage,
  belowImageAt,
  hideTitleCell = false,
  titleCellAt,
  titleClassName,
  tagClassName,
  bylineClassName,
  rowThree,
  rowThreeAt = "lg:mt-10 lg:col-start-3 lg:col-span-3 lg:row-start-2",
  className,
  gridClassName,
  extra,
}: {
  title: React.ReactNode;
  // Stacked: above the title (an article's series or category); otherwise
  // cols 10–11, row 1
  tag?: React.ReactNode;
  // The author (an article's: text-2, desktop text-4). Stacked: under the title; otherwise cols
  // 3–5, row 2
  byline?: React.ReactNode;
  // Under the title, 20px down (the home hero's text)
  note?: React.ReactNode;
  // An article's: `tag`, the title and `byline` in one cell, the hero
  // a screen tall
  stacked?: boolean;
  // The large title (default on)
  bigTitle?: boolean;
  image?: { asset?: unknown; alt?: string } | null;
  alt: string;
  // The image's columns on desktop (lg: classes)
  imageAt?: string;
  // Under the image, in its column; with `belowImageAt`, a grid item of
  // its own placed there on desktop
  belowImage?: React.ReactNode;
  belowImageAt?: string;
  // Leave out the title's own cell (when `belowImage` has the title)
  hideTitleCell?: boolean;
  // Where the title's cell sits on desktop (default cols 1–6, row 1; 6
  // columns wide)
  titleCellAt?: string;
  // The title's size (in place of the default)
  titleClassName?: string;
  // Stacked: the size of `tag` and of `byline` (in place of the defaults)
  tagClassName?: string;
  bylineClassName?: string;
  // Below the rest (a series' articles on mobile), the full width on
  // mobile; placed by `rowThreeAt` on desktop
  rowThree?: React.ReactNode;
  rowThreeAt?: string;
  // Added to the hero's outer box
  className?: string;
  // Added to the grid itself (e.g. dropping its row heights and padding)
  gridClassName?: string;
  // Laid over the hero (positioned against its outer box)
  extra?: React.ReactNode;
}) {
  // Mobile: everything but the image in cols 2–4
  const CONTENT = "col-start-2 col-span-3";
  return (
    <div
      className={`relative bg-background ${stacked ? "h-[calc(100dvh-20px)] overflow-hidden" : "h-auto pt-15 lg:pt-0"} ${className ?? ""}`}
    >
      <div
        // The drunk filter moves its text too (DrunkFilter)
        data-drunk-display
        className={`${stacked ? "" : "h-auto"} pt-5 [&_*]:[font-feature-settings:normal] grid content-start lg:content-normal grid-cols-4 gap-x-3 gap-y-10 px-5 lg:px-10 lg:py-10 pb-10 font-baskervilleNeoText text-4 text-foreground lg:grid-cols-12 lg:grid-rows-[minmax(--spacing(20),auto)_minmax(--spacing(20),auto)_auto_auto] lg:gap-y-10 ${gridClassName ?? ""}`}
      >
        {/* The title, `note` under it; stacked: `tag` above it
            and `byline` under it. Mobile: 4 columns wide; desktop: 6 */}
        {!hideTitleCell && (
          <div
            className={`col-start-1 col-span-4 flex flex-col gap-5 ${titleCellAt ?? "lg:col-start-1 lg:col-span-6 lg:row-start-1"}`}
          >
            {/* Stacked: the series right above the title (no gap); the author 20px below */}
            <div className="flex flex-col gap-0">
              {stacked && tag && (
                <p className={tagClassName ?? "text-2 lg:text-6"}>{tag}</p>
              )}
              {/* text-6 on desktop (an article's, as its series: text-2 on
                  mobile), unless `titleClassName` */}
              <p className={titleClassName ?? (stacked ? "text-2 lg:text-6" : "lg:text-6")}>
                {title}
              </p>
            </div>
            {note}
            {stacked && byline && (
              <div className={bylineClassName ?? "text-2 lg:text-4"}>{byline}</div>
            )}
          </div>
        )}

        {/* The image: first on mobile (cols 1–3; an article's cols 1–2,
            20px above the series; a series', 20px above its
            title (`belowImageAt`): the grid's 40px gap less 20px) */}
        {!!image?.asset && (
          <div
            className={`-order-1 col-start-1 ${stacked ? "col-span-2 -mb-5" : belowImageAt ? "col-span-3 -mb-5" : "col-span-3 mb-10"} lg:mb-0 lg:order-none ${imageAt} self-start lg:row-start-2 lg:row-span-3 lg:col-span-1`}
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
            {belowImage && !belowImageAt && (
              <div className="mt-5">{belowImage}</div>
            )}
          </div>
        )}

        {/* `belowImage` as its own item (mobile: right after the image,
            the full width; `rowThree` the grid's 40px below it) */}
        {belowImage && belowImageAt && (
          <div
            className={`-order-1 col-start-1 col-span-4 lg:order-none ${belowImageAt}`}
          >
            {belowImage}
          </div>
        )}

        {!stacked && byline && (
          <div
            className={`${CONTENT} text-1 lg:col-start-3 lg:col-span-3 lg:row-start-2`}
          >
            {byline}
          </div>
        )}

        {!stacked && tag && (
          <p
            className={`${CONTENT} lg:col-start-10 lg:col-span-2 lg:row-start-1`}
          >
            {tag}
          </p>
        )}

        {rowThree && (
          <div className={`col-start-1 col-span-4 ${rowThreeAt}`}>{rowThree}</div>
        )}

        {/* The title again, large (desktop text-9), in row 4; an article's
            (stacked) and with `bigTitle` off: for screen readers only */}
        {bigTitle && !stacked ? (
          <h1 className="relative z-10 col-start-1 col-span-4 text-center lg:col-start-3 lg:col-span-8 lg:row-start-4 lg:text-9">
            {title}
          </h1>
        ) : (
          <h1 className="sr-only">{title}</h1>
        )}
      </div>
      {/* `extra`: laid over the hero (HomeHero's "Affär ☟") */}
      {extra}
    </div>
  );
}
