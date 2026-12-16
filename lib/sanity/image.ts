import { createImageUrlBuilder as imageUrlBuilder } from "@sanity/image-url";
import { client } from "./client";

const builder = imageUrlBuilder(client);

export function urlFor(source: any) {
  return builder.image(source);
}

// An image's proportions (width / height), from its Sanity reference
// ("image-<id>-1200x1600-jpg") and its crop, if any; 3:4 if not known
export function imageRatio(
  image?: {
    asset?: unknown;
    crop?: { top?: number; bottom?: number; left?: number; right?: number };
  } | null,
) {
  const asset = image?.asset as { _ref?: string; _id?: string } | undefined;
  const size = (asset?._ref ?? asset?._id)?.match(/-(\d+)x(\d+)-/);
  if (!size) return 3 / 4;
  const { top = 0, bottom = 0, left = 0, right = 0 } = image?.crop ?? {};
  return (
    (Number(size[1]) * (1 - left - right)) /
    (Number(size[2]) * (1 - top - bottom))
  );
}
