"use client";

import GridHero from "./GridHero";
import { ABOUT_TEXT } from "./Hero";

// The home page's hero, as an article's and a series' (GridHero, on the 12
// columns): "En tids skrift" in italics (col 3), the about text below it,
// and `image` (a random one from the Media Library, picked by the page) in
// cols 7–9; on desktop the screen's height; `jump`: a button near its
// bottom scrolling to what follows
export default function HomeHero({
  image,
  title = "En tids skrift",
  text = ABOUT_TEXT,
  jump,
  hidden = false,
}: {
  image?: { asset?: unknown; alt?: string } | null;
  // The italic title and the text below it (default: the home page's)
  title?: string;
  text?: string;
  // A button near the hero's bottom ("Affär ☟") that scrolls down to the
  // element with this id (the shop's grid…)
  jump?: { label: string; target: string };
  hidden?: boolean;
}) {
  // Hidden (for now on the articles page; its content starts
  // 192px down instead: mt-48)
  if (hidden) return null;
  return (
    <GridHero
      title={title}
      note={<p className="hyphens-auto">{text}</p>}
      image={image}
      // The image in cols 10–12, its top 120px down (as the title's
      // capitals: in the title's row, moved down by the room above them),
      // no taller than the screen (down to 40px above its bottom), its
      // width its own (at most the columns'), against the right edge
      imageAt="lg:col-[10/span_3]! lg:row-start-1! lg:row-span-1! lg:mt-[calc(0.149*var(--text-6))] lg:[&_img]:w-auto lg:[&_img]:max-w-full lg:[&_img]:max-h-[calc(100vh-160px)] lg:[&_img]:ml-auto"
      alt=""
      bigTitle={false}
      // The title text-6
      titleClassName="text-6"
      // The screen's height (mobile: at least). Its text and image centred vertically in it (80px clear
      // of the navbar on mobile)
      // Desktop: from the top, the title's capitals 120px down, level
      // with "Tidskriften" in the menu (a text-6 line's room above its
      // capitals: Baskerville Neo Text's ascent 744, capitals 704 of 1000,
      // line height 1.25, so 0.149em)
      className="flex flex-col justify-center pt-20! pb-10 min-h-svh lg:min-h-0 lg:h-screen lg:justify-start lg:pt-[calc(120px-0.149*var(--text-6))]! lg:pb-0 lg:overflow-hidden bg-neutral-100"
      // No fixed row heights, gaps or padding in the grid, so what's
      // centred is just the text and the image. Desktop: its columns
      // between where the shop's and the articles' grids start
      // (--nav-room) and 20px from the right, as theirs
      gridClassName="lg:grid-rows-none! lg:gap-y-0! lg:pt-0! lg:pb-0! lg:pl-(--nav-room)! lg:pr-5!"
      extra={
        jump && (
          // 80px from the hero's bottom, in col 3 (col 2 on mobile): the
          // label, and a hand pointing down (☟) 8px past 110px, where the
          // navbar's hand (☜) sits; a click scrolls to `target`'s top
          <div className="pointer-events-none absolute inset-x-0 bottom-20 grid grid-cols-4 gap-x-3 px-5 lg:grid-cols-12 ">
            <button
              type="button"
              onClick={() =>
                document
                  .getElementById(jump.target)
                  ?.scrollIntoView({ behavior: "smooth", block: "start" })
              }
              className="pointer-events-auto relative col-start-2 w-[110px] cursor-pointer text-left font-baskervilleNeoText text-1 underline-offset-4 hover:underline lg:col-start-3 after:absolute after:left-full after:ml-2 after:content-['☟'] after:font-baskervilleNeoDisplay after:text-[1em] after:leading-none"
            >
              {jump.label}
            </button>
          </div>
        )
      }
    />
  );
}
