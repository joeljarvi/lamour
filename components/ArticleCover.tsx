"use client";

import Image from "next/image";
import { useTranslations } from "next-intl";
import { Link } from "@/i18n/navigation";
import type { Article } from "@/lib/contexts/ArticlesContext";
import { urlFor } from "@/lib/sanity/image";
import { articleTitle } from "@/lib/articleTitle";
import { cn } from "@/lib/utils";
import { tileColor } from "@/lib/tileColor";
import Ticker from "./Ticker";
import { IMAGE_LOOK, ISSUE_BOX } from "./ShopCover";

// An article's or a series' image box: the shop covers' (ISSUE_BOX), every
// image equally far in: 80px (mobile 40px)
export const ARTICLE_BOX = cn(ISSUE_BOX, "p-10 lg:p-20");

// One article in the articles grid, as a shop cover (ShopCover): its cover
// image in a grey box, the article's colour in its place when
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
    <div className={cn("group flex flex-col gap-5 w-auto", className)}>
      <Link href={href} aria-label={title} className={ARTICLE_BOX}>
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
    return <span aria-hidden className={cn("block w-full h-full", color)} />;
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

// A cover's caption, as the shop's (ShopCover): the title on one line (a
// ticker if too long), then at the row's right end, on mobile below the
// title, in the theme's colour `children` ("Läs nu", "Serie · 3 artiklar")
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
    <div className="flex w-full min-w-0 flex-col px-5 font-baskervilleNeoText text-2 text-foreground lg:flex-row lg:items-baseline lg:gap-x-9">
      <h3 className="min-w-0 text-left lg:flex-1">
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
