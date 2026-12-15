"use client";

import { useTranslations } from "next-intl";
import { Link } from "@/i18n/navigation";
import type { Series } from "@/lib/contexts/ArticlesContext";
import { cn } from "@/lib/utils";
import { tileColor } from "@/lib/tileColor";
import { coverBoxStyle, FILL_BOX } from "@/lib/coverStyles";
import { CoverCaption, CoverImage } from "./ArticleCover";

// A series in the articles grid, looking like an article's cover
// (ArticleCover): its cover image as wide as its column (a colour when it has
// none), then its title and "Serie · 3 artiklar". The cover links to the
// series' page (/articles/series/[slug])
export default function SeriesCover({
  series,
  count,
  index,
  className,
}: {
  series: Series;
  // How many of its articles are shown
  count: number;
  // Picks the colour when it has no cover image
  index: number;
  className?: string;
}) {
  const t = useTranslations("Article");
  return (
    <div className={cn("@container group flex flex-col gap-5 w-auto", className)}>
      <Link
        href={`/articles/series/${series.slug.current}`}
        aria-label={series.title}
        className={FILL_BOX}
        style={
          series.coverImage?.asset
            ? coverBoxStyle(series.coverImage)
            : undefined
        }
      >
        <CoverImage
          image={series.coverImage}
          alt={series.coverImage?.alt ?? series.title}
          color={tileColor(index)}
        />
      </Link>
      <CoverCaption title={series.title}>
        {t("seriesCount", { count })}
      </CoverCaption>
    </div>
  );
}
