import { imageDimensions } from "@/lib/sanity/image";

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

// A cover in the grids (the shop's, the articles' and the series'): as wide
// as its column, the whole image in its own proportions (nothing cut off),
// edge to edge; a taller one narrower, at the grids' one max height
// (coverBoxStyle). Hovered, a border in the theme's colour over the image
export const FILL_BOX =
  "relative block w-full overflow-hidden after:pointer-events-none after:absolute after:inset-0 after:border after:border-transparent after:transition-colors after:duration-300 hover:after:border-primary";
export const FILL_IMAGE = "block w-full h-auto";
// On the box: its width, so that no cover is taller than 1.47 × its column's
// width (just above the ordinary issues', which stay full width). cqw: the tile is a container
const MAX_HEIGHT = 147;
export function coverBoxStyle(image: unknown): React.CSSProperties {
  const { width, height } = imageDimensions(image);
  return { width: `min(100%, ${((MAX_HEIGHT * width) / height).toFixed(2)}cqw)` };
}
// In its place without an image: a square
export const FILL_EMPTY = "block w-full aspect-square";

// The caption under a cover: 20px down (on mobile the tile's gap-5); 20px
// in on the left on desktop (none on mobile); on the right 40px on mobile,
// 20px on desktop
export const CAPTION_LOOK = "lg:pt-5 lg:pl-5 pr-10 lg:pr-5";
