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
// square, the cover centred in it, 40px in
export const BOX_LOOK =
  "aspect-square items-center justify-center py-10 px-10 bg-neutral-100 hover:border-primary hover:border";
// The cover in that box: as large as fits, its proportions kept
export const IMAGE_LOOK = "w-full h-full object-contain object-center";

// The caption under a cover: 20px down (on mobile the tile's gap-5); 20px
// in on the left on desktop (none on mobile); on the right 40px on mobile,
// 20px on desktop
export const CAPTION_LOOK = "lg:pt-5 lg:pl-5 pr-10 lg:pr-5";
