// The shop's cover styles (ShopCover), in a plain module so server
// components (the subscribe page) can use them too, not only client ones

// The square box an issue's cover sits in (the shop's tiles, the issue
// page's header): a border (no shadow); the cover centred in it (COVER_IN_BOX: every cover the same
// height, 75% of the box, its width its own)
export const COVER_BOX =
  "relative flex aspect-square min-h-0 overflow-hidden items-center justify-start  transition-all duration-300 bg-background   p-0 border-transparent hover:border-primary hover:border   ";
export const COVER_IN_BOX =
  "block h-full  w-auto max-w-[90%] object-left shadow";

// A grid cover's box (the shop's, the articles', the plans'): a grey
// square, the cover centred in it, 24px in
export const BOX_LOOK =
  "aspect-square items-center justify-center p-6 bg-neutral-100 hover:border-primary hover:border";
// The cover in that box: as large as fits, its proportions kept
export const IMAGE_LOOK = "w-full h-full object-contain object-center";

// The grids of covers (the shop's, the articles', a series'), in the size
// chosen in "Inställningar" (lib/coverSize). Which columns the covers are on,
// and how many a row: globals.css (cover-grid, cover-cell). The rows 256px
// apart (mobile: 96px)
export const COVER_GRID =
  "cover-grid grid gap-x-(--grid-gap) gap-y-24 lg:gap-y-64 -mx-3 px-6 pb-6 list-none";
export const COVER_CELL = "cover-cell";

// A cover in the grids (the shop's, the articles' and the series'): a
// 3:4 box on the page's background, the image filling it
export const TILE_BOX =
  "relative block w-full min-h-0 aspect-3/4 bg-background";
// The image in it: as large as fits in that room (the same for every cover,
// not to the issues' scale), whole, its proportions kept
export const TILE_IMAGE =
  "block size-full object-contain object-center drop-shadow-[0_1px_3px_rgb(0_0_0/0.15)]";

// The caption in the grids: as wide as the image, right under it, 12px in on
// every side; what's in it centred by each cover
export const TILE_CAPTION =
  "w-full p-3 font-baskervilleNeoText text-2 text-foreground";

// The caption under a cover: 12px down (on mobile the tile's gap); 12px
// in on the left on desktop (none on mobile); on the right 24px on mobile,
// 12px on desktop
export const CAPTION_LOOK = "lg:pt-3 lg:pl-3 pr-6 lg:pr-3";
