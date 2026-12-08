// The shop's cover styles (ShopCover), in a plain module so server
// components (the subscribe page) can use them too, not only client ones

// The square box an issue's cover sits in (the shop's tiles, the issue
// page's header): a border (no shadow); the cover centred in it (COVER_IN_BOX: every cover the same
// height, 75% of the box, its width its own)
export const COVER_BOX =
  "relative flex aspect-square min-h-0 overflow-hidden items-center justify-start  transition-all duration-300 bg-background   p-0 border-transparent hover:border-primary hover:border   ";
export const COVER_IN_BOX =
  "block h-full  w-auto max-w-[90%] object-left shadow";

// How the cover is shown: 1 the tile's full width at its own height; 2 in
// a square, centred; 3 in a 3:4 box, at its bottom left
export type CoverView = 1 | 2 | 3;
export const BOX_LOOK: Record<CoverView, string> = {
  1: "aspect-auto",
  2: "aspect-square items-center justify-center py-10 px-10 bg-neutral-100 hover:border-primary hover:border",
  3: "aspect-3/4 items-end justify-start",
};
export const IMAGE_LOOK: Record<CoverView, string> = {
  1: "w-full h-auto",
  2: "w-full h-full object-contain object-center",
  3: "w-full h-full object-contain object-left-bottom",
};

// The caption under a cover: on mobile 20px down (the tile's gap-5); on
// desktop by the view (views 1, 3: 8px down; view 2: 20px down); 20px in on
// the left on desktop (none on mobile); on the right 40px on mobile, 20px
// on desktop
export const CAPTION_LOOK = (view: CoverView) =>
  view === 2 ? "lg:pt-5 lg:pl-5 pr-10 lg:pr-5" : "lg:mt-2 lg:pl-5 pr-10 lg:pr-5";
