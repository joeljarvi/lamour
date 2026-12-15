import Image from "next/image";
import { urlFor } from "@/lib/sanity/image";
import type { HeroImage } from "@/lib/siteSettings";

// A page's hero (the about and the subscribe page: lib/siteSettings): a full
// screen with its heading and an image, if it has one, in the middle; the
// page's content below it. `children`: a text right below the heading (the
// section grows past the screen if it doesn't fit)
export default function Hero({
  title,
  image,
  children,
}: {
  title: string;
  image?: HeroImage;
  children?: React.ReactNode;
}) {
  return (
    <section className="flex min-h-dvh w-full flex-col items-center justify-center gap-y-10 px-5 pt-15 pb-5 text-center font-baskervilleNeoText">
      <div className="flex flex-col items-center gap-y-5 lg:max-w-[calc(100vw-2*var(--nav-end)-64px)]">
        <h1 className="text-6 text-balance">{title}</h1>
        {children}
      </div>
      {image && (
        <Image
          src={urlFor(image).width(1600).url()}
          alt={image.alt ?? ""}
          width={image.width}
          height={image.height}
          priority
          sizes="(min-width: 1024px) 50vw, 100vw"
          // Its own proportions, at most 60% of the screen's height; desktop:
          // clear of the menu on its left, and as far in on the right
          className="h-auto max-h-[60dvh] w-auto max-w-full object-contain lg:max-w-[calc(100vw-2*var(--nav-end)-64px)]"
        />
      )}
    </section>
  );
}
