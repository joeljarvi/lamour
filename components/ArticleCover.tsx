"use client";

import Image from "next/image";
import { useTranslations } from "next-intl";
import { Link } from "@/i18n/navigation";
import type { Article } from "@/lib/contexts/ArticlesContext";
import { urlFor } from "@/lib/sanity/image";
import { articleTitle } from "@/lib/articleTitle";
import { cn } from "@/lib/utils";
import { tileColor } from "./ArticleTile";
import {
  BOX_LOOK,
  CAPTION_LOOK,
  COVER_BOX,
  IMAGE_LOOK,
} from "./ShopCover";

// One article in the articles grid, as a shop cover (ShopCover): its cover
// image in a grey square, the article's colour in its place when
// it has no image; linking to the article. Below it, as the shop's
// caption: the title (a ticker if too long) and "Läs nu"
export default function ArticleCover({
  article,
  index,
  className,
}: {
  article: Article;
  // Position in the articles list, picking the colour of an article
  // without a cover image
  index: number;
  className?: string;
}) {
  const t = useTranslations("Article");
  const title = articleTitle(article.title);
  const href = `/articles/${article.slug.current}`;
  return (
    <div className={cn("group flex flex-col gap-5 lg:gap-0 w-auto", className)}>
      <Link
        href={href}
        aria-label={title}
        className={cn(
          COVER_BOX,
          "w-full overflow-visible hover:opacity-90",
          BOX_LOOK,
        )}
      >
        <CoverImage
          image={article.coverImage}
          alt={article.coverImage?.alt ?? title}
          color={tileColor(index, article.color)}
        />
      </Link>
      {/* "Läs nu": desktop only */}
      <CoverCaption title={title} rightClassName="hidden lg:block">
        <Link
          href={href}
          className="normal-case tracking-wide underline-offset-4 hover:underline"
        >
          {t("readNow")}
        </Link>
      </CoverCaption>
    </div>
  );
}

// A cover's image, as large as fits (IMAGE_LOOK) with a drop shadow; a
// block of colour filling the box in its place without one
export function CoverImage({
  image,
  alt,
  color,
}: {
  image?: { asset?: unknown; alt?: string } | null;
  alt: string;
  color: string;
}) {
  if (!image?.asset)
    return (
      <span
        aria-hidden
        className={cn("block w-full h-full", color)}
      />
    );
  return (
    <Image
      src={urlFor(image).width(1200).url()}
      alt={alt}
      width={1200}
      height={1600}
      sizes="(min-width: 1024px) 25vw, 50vw"
      className={cn(
        "block drop-shadow-[0_1px_3px_rgb(0_0_0/0.15)]",
        IMAGE_LOOK,
      )}
    />
  );
}

// A cover's caption, as the shop's: the title (text-2 small capitals,
// wrapping onto more lines if long), then on the right, in the theme's colour
// (small capitals, swashes), `children` ("Läs nu", "Serie · 3 artiklar")
export function CoverCaption({
  title,
  children,
  rightClassName,
}: {
  title: string;
  children: React.ReactNode;
  // Added to the right side (e.g. hidden on mobile)
  rightClassName?: string;
}) {
  return (
    <div
      className={cn(
        "flex flex-col justify-start items-start gap-0 text-foreground",
        CAPTION_LOOK,
      )}
    >
      {/* The title, then below it the right-hand part ("Läs nu", "Serie
          · 3 artiklar"), lined up with it */}
      <div className="flex w-full min-w-0 flex-col items-start gap-y-1">
        {/* The title, wrapping onto more lines as needed */}
        <h3 className="min-w-0 pl-5 text-left font-baskervilleNeoText text-2 tracking-normal [font-variant-caps:all-small-caps] break-words">
          {title}
        </h3>
        <div
          className={cn(
            "pl-5 font-baskervilleNeoText text-2 tracking-wide text-primary [font-variant-caps:all-small-caps] [font-feature-settings:'swsh'_1]",
            rightClassName,
          )}
        >
          {children}
        </div>
      </div>
    </div>
  );
}
