import { createImageUrlBuilder as imageUrlBuilder } from "@sanity/image-url";
import { client } from "./client";

const builder = imageUrlBuilder(client);

export function urlFor(source: any) {
  return builder.image(source);
}

// An image's size as urlFor delivers it, `width` wide: its own proportions
// (read from its asset reference, "image-<id>-<width>x<height>-<format>"),
// less what's cropped off in Sanity; 3:4 if they can't be read
export function imageDimensions(image: unknown, width = 1200) {
  const { asset, crop } = (image ?? {}) as {
    asset?: { _ref?: string };
    crop?: { top: number; bottom: number; left: number; right: number };
  };
  const match = asset?._ref?.match(/-(\d+)x(\d+)-/);
  if (!match) return { width, height: Math.round((width * 4) / 3) };
  const w = Number(match[1]) * (1 - (crop?.left ?? 0) - (crop?.right ?? 0));
  const h = Number(match[2]) * (1 - (crop?.top ?? 0) - (crop?.bottom ?? 0));
  return { width, height: Math.round((width * h) / w) };
}
