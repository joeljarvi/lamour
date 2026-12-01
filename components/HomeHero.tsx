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
  // Hidden (for now on the home and articles pages; their content starts
  // 192px down instead: mt-48)
  if (hidden) return null;
  return (
    <GridHero
      title={title}
      note={<p className="hyphens-auto">{text}</p>}
      image={image}
      // The image in cols 7–9
      imageAt="lg:col-start-7 lg:col-span-3"
      alt=""
      bigTitle={false}
      // Mobile: at least the screen less 60px, so the top 60px of what
      // follows (the shop's grid…) shows below it; desktop: the screen's
      // height. Its text and image centred vertically in it (80px clear
      // of the navbar on mobile)
      className="flex flex-col justify-center pt-20! pb-10 min-h-[calc(100svh-60px)] lg:min-h-0 lg:h-screen lg:pt-0! lg:pb-0 lg:overflow-hidden"
      // No fixed row heights, gaps or padding in the grid, so what's
      // centred is just the text and the image
      gridClassName="lg:grid-rows-none! lg:gap-y-0! lg:pt-0! lg:pb-0!"
      extra={
        jump && (
          // 80px from the hero's bottom, in col 3 (col 2 on mobile): the
          // label, and a hand pointing down (☟) 8px past 110px, where the
          // navbar's hand (☜) sits; a click scrolls to `target`'s top
          <div className="pointer-events-none absolute inset-x-0 bottom-20 grid grid-cols-4 gap-x-3 px-5 lg:grid-cols-12">
            <button
              type="button"
              onClick={() =>
                document
                  .getElementById(jump.target)
                  ?.scrollIntoView({ behavior: "smooth", block: "start" })
              }
              className="pointer-events-auto relative col-start-2 w-[110px] cursor-pointer text-left font-baskervilleNeoText text-1 underline-offset-4 hover:underline lg:col-start-3 after:absolute after:left-full after:ml-2 after:content-['☟'] after:font-baskervilleNeoDisplay after:text-[1.45em] after:leading-none"
            >
              {jump.label}
            </button>
          </div>
        )
      }
    />
  );
}
