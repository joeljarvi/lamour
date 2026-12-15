"use client";

import Image from "next/image";
import { useTranslations } from "next-intl";
import { Link } from "@/i18n/navigation";
import type { Article } from "@/lib/contexts/ArticlesContext";
import { imageDimensions, urlFor } from "@/lib/sanity/image";
import { articleTitle } from "@/lib/articleTitle";
import { cn } from "@/lib/utils";
import { tileColor } from "@/lib/tileColor";
import Ticker from "./Ticker";
import { coverBoxStyle, FILL_BOX, FILL_EMPTY, FILL_IMAGE } from "@/lib/coverStyles";

// One article in the articles grid, as a shop cover (ShopCover): its cover
// image, as wide as its column, the article's colour in its place when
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
    <div className={cn("@container group flex flex-col gap-5 w-auto", className)}>
      <Link
        href={href}
        aria-label={title}
        className={FILL_BOX}
        style={
          article.coverImage?.asset
            ? coverBoxStyle(article.coverImage)
            : undefined
        }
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
          className="normal-case underline-offset-4 hover:underline"
        >
          {t("readNow")}
        </Link>
      </CoverCaption>
    </div>
  );
}

// A cover's image, as wide as its column (FILL_IMAGE); a square of colour
// in its place without one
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
    return <span aria-hidden className={cn(FILL_EMPTY, color)} />;
  return (
    <Image
      src={urlFor(image).width(1200).url()}
      alt={alt}
      {...imageDimensions(image)}
      sizes="(min-width: 1024px) 25vw, 50vw"
      className={FILL_IMAGE}
    />
  );
}

// A cover's caption, as the shop's (ShopCover): the title on one line (a
// ticker if too long), then at the row's right end, below the title when the
// cover is narrow (under 240px), in the theme's colour `children` ("Läs nu", "Serie · 3 artiklar")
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
    // 20px in on both sides, 20px below the cover (the tile's gap)
    <div className="flex w-full min-w-0 flex-col px-5 font-baskervilleNeoText text-2 text-foreground @[15rem]:flex-row @[15rem]:items-baseline @[15rem]:gap-x-9">
      <h3 className="w-full min-w-0 text-left @[15rem]:w-auto @[15rem]:flex-1">
        <Ticker
          text={title}
          align="left"
          className="font-baskervilleNeoText text-2"
        />
      </h3>
      <div className={cn("shrink-0 text-primary", rightClassName)}>
        {children}
      </div>
    </div>
  );
}
