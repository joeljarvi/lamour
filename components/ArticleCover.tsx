"use client";

import Image from "next/image";
import { useTranslations } from "next-intl";
import { Link } from "@/i18n/navigation";
import type { Article } from "@/lib/contexts/ArticlesContext";
import { urlFor } from "@/lib/sanity/image";
import { COVER_IMAGE_SIZES, useCoverSize } from "@/lib/coverSize";
import { articleTitle } from "@/lib/articleTitle";
import { cn } from "@/lib/utils";
import { tileColor } from "@/lib/tileColor";
import Ticker from "./Ticker";
import { TILE_BOX, TILE_CAPTION, TILE_IMAGE } from "@/lib/coverStyles";

// One article in the articles grid, as a shop cover (ShopCover): its cover
// image in its box, the article's colour in its place when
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
    <div className={cn("group flex flex-col w-auto", className)}>
      <Link href={href} aria-label={title} className={TILE_BOX}>
        <CoverImage
          image={article.coverImage}
          alt={article.coverImage?.alt ?? title}
          color={tileColor(index, article.color)}
        />
      </Link>
      {/* "Läs nu": desktop only */}
      <CoverCaption title={title} belowClassName="hidden lg:block">
        <Link
          href={href}
          className="normal-case underline-offset-4 hover:underline"
        >
          {t("readNow")}
        </Link>
      </CoverCaption>
    </div>
  );
}

// A cover's image, whole, as large as fits (TILE_IMAGE); a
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
  const size = useCoverSize();
  if (!image?.asset)
    return <span aria-hidden className={cn("block w-full h-full", color)} />;
  return (
    <Image
      src={urlFor(image).width(1200).url()}
      alt={alt}
      width={1200}
      height={1600}
      sizes={COVER_IMAGE_SIZES[size]}
      className={TILE_IMAGE}
    />
  );
}

// A cover's caption, as the shop's (ShopCover): the title on one line (a
// ticker if too long), then right below it, in the theme's colour `children` ("Läs nu",
// "Serie · 3 artiklar"); centred
export function CoverCaption({
  title,
  children,
  belowClassName,
}: {
  title: string;
  children: React.ReactNode;
  // Added to what's below the title (e.g. hidden on mobile)
  belowClassName?: string;
}) {
  return (
    <div className={cn(TILE_CAPTION, "text-center")}>
      <h3>
        <Ticker text={title} className="font-baskervilleNeoText text-2" />
      </h3>
      <div className={cn("text-primary", belowClassName)}>{children}</div>
    </div>
  );
}
