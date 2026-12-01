import { client } from "@/lib/sanity/client";
import { mediaImagesQuery } from "@/lib/sanity/queries";

type MediaImage = { asset?: unknown; alt?: string };

// Each page's place in the rotation, so pages built in the same hour show
// different images (as long as the library has enough of them)
const OFFSETS = { home: 0, articles: 1, subscribe: 2 } as const;

// An image from the Media Library (a video's poster in its place) for a
// page's hero (HomeHero), changing every hour (the pages revalidate
// hourly), a different one for each page; null when there are none
export async function randomMediaImage(
  page: keyof typeof OFFSETS = "home",
): Promise<MediaImage | null> {
  const media = await client
    .fetch<{ image: MediaImage }[]>(mediaImagesQuery)
    .catch(() => []);
  if (media.length === 0) return null;
  const hour = Math.floor(Date.now() / 3_600_000);
  return media[(hour + OFFSETS[page]) % media.length].image;
}
