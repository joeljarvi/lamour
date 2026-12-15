"use client";

import { cn } from "@/lib/utils";
import Ticker from "./Ticker";
import Image from "next/image";
import { useTranslations } from "next-intl";
import { Link } from "@/i18n/navigation";
import type { Issue } from "@/lib/contexts/IssuesContext";
import { imageDimensions, urlFor } from "@/lib/sanity/image";
import { issueNumberLabel, issueTitle, issueTitleCase } from "@/lib/issueTitle";
import { useCart } from "@/lib/contexts/CartContext";

// One issue in the shop: its cover (linking to the issue's page), then its number + title, and below them the price with "Lägg i
// korg" on the same baseline at the right (revealed on hover); sold out
// issues say so instead

// The cover styles live in lib/coverStyles (shared with server pages)
import {
  BOX_LOOK,
  COVER_BOX,
  coverBoxStyle,
  FILL_BOX,
  FILL_EMPTY,
  FILL_IMAGE,
  IMAGE_LOOK,
} from "@/lib/coverStyles";
export {
  BOX_LOOK,
  CAPTION_LOOK,
  COVER_BOX,
  COVER_IN_BOX,
  IMAGE_LOOK,
} from "@/lib/coverStyles";

// How tall an issue is (mm: its Dimensions in Sanity): the longer side, as
// some have their width and height the other way round. A5 when not filled in
const DEFAULT_HEIGHT = 210;
function issueHeight(issue: Issue) {
  const { width, height } = issue.dimensions?.cover ?? {};
  return Math.max(width ?? 0, height ?? 0) || DEFAULT_HEIGHT;
}
// The height (mm) that fills the box: the tallest issue's. Every cover is
// drawn to this one scale, so they compare as the real issues do
const FULL_HEIGHT = 300;
// On the cover's image (ISSUE_IMAGE): its height to that scale (--cover-h)
export function issueCoverStyle(issue: Issue) {
  const height = Math.min(100, (issueHeight(issue) / FULL_HEIGHT) * 100);
  return { "--cover-h": `${height}%` } as React.CSSProperties;
}

// An issue's image box on its page (IssuePage; in the shop's grid the cover
// is as wide as its column: FILL_BOX): the full
// width, a square on BOX_LOOK's grey (desktop: 3:4), the cover 40px in
// (mobile 20px). The border is always there, only see-through, so nothing
// moves when it's coloured. Not clipped, so the covers' shadows show at the
// edges
export const ISSUE_BOX = cn(
  COVER_BOX,
  BOX_LOOK,
  "w-full overflow-visible border border-transparent p-5 lg:aspect-3/4 lg:p-10",
);
// The cover in it: as tall as the issue is, to scale (issueCoverStyle; on
// desktop a little smaller), its proportions kept; a drop shadow (following
// the cover itself, not the room a contained image leaves around it)
export const ISSUE_IMAGE = cn(
  "block drop-shadow-[0_1px_3px_rgb(0_0_0/0.15)]",
  IMAGE_LOOK,
  "h-(--cover-h) lg:h-[calc(var(--cover-h)*0.83)]",
);

export default function ShopCover({
  issue,
  className,
}: {
  issue: Issue;
  className?: string;
}) {
  const t = useTranslations("Issue");
  const { addToCart, setDrawerOpen } = useCart();
  const soldOut = issue.inStock === false;

  return (
    // The cover in its box, then the caption below it
    <div className={`@container group flex flex-col gap-5 w-auto ${className ?? ""}`}>
      <Link
        href={`/shop/${issue.slug.current}`}
        scroll={false}
        aria-label={issueTitle(issue.title)}
        // Its box (FILL_BOX), as tall as the cover
        style={issue.cover?.asset ? coverBoxStyle(issue.cover) : undefined}
        className={cn(
          FILL_BOX,
          // Sold out: a border in the theme's colour (the cover faded,
          // a cross over it, below)
          soldOut && "after:border-primary",
        )}
      >
        {issue.cover?.asset ? (
          <Image
            src={urlFor(issue.cover).width(1200).url()}
            alt={issue.cover.alt ?? issueTitle(issue.title)}
            {...imageDimensions(issue.cover)}
            sizes="(min-width: 1024px) 25vw, 50vw"
            className={cn(
              FILL_IMAGE,
              // Sold out: faded and a little blurred
              soldOut && "opacity-30 blur-[2px]",
            )}
          />
        ) : (
          <span aria-hidden className={cn(FILL_EMPTY, "bg-neutral-100")} />
        )}
        {/* Sold out: a big cross over the faded cover, corner to corner
            of the box, in the theme's colour (1px lines whatever the box's
            size) */}
        {soldOut && (
          <svg
            aria-hidden
            viewBox="0 0 100 100"
            preserveAspectRatio="none"
            className="pointer-events-none absolute inset-0 size-full text-primary"
          >
            <path
              d="M0 0 L100 100 M100 0 L0 100"
              stroke="currentColor"
              strokeWidth={1}
              vectorEffect="non-scaling-stroke"
              fill="none"
            />
          </svg>
        )}
      </Link>

      {/* The caption under the cover (CAPTION_LOOK) */}
      <div
        className={cn(
          // 20px in on both sides, 20px below the cover (the tile's gap)
          "flex flex-col justify-start items-start gap-0 text-foreground px-5",
        )}
      >
        {/* The number, then the title on one line (scrolling as a ticker if
            it's longer than the space left) and the price: at the row's
            right end, below the title when the cover is narrow (under 240px) */}
        <div className="flex w-full min-w-0 items-baseline gap-x-2 font-baskervilleNeoText text-2">
          {/* "20." before the title ("20. Resenärer") */}
          <span className="shrink-0">
            {issueNumberLabel(issue, { hash: false })}.
          </span>
          <div className="flex min-w-0 flex-1 flex-col @[15rem]:flex-row @[15rem]:items-baseline @[15rem]:gap-x-9">
            <h3 className="w-full min-w-0 text-left @[15rem]:w-auto @[15rem]:flex-1">
              <Ticker
                text={issueTitleCase(issue.title)}
                align="left"
                className="font-baskervilleNeoText text-2"
              />
            </h3>
            {/* The price ("SLUTSÅLD" when sold out), with Baskerville Neo's
                swashes (on capitals only, so SLUTSÅLD); clicking it adds the
                issue to the cart (and opens the cart) */}
            <div className="flex shrink-0 items-baseline text-primary [font-feature-settings:'swsh'_1]">
              {soldOut ? (
                // In capitals: Baskerville Neo's swashes are on capitals only
                // (SLUTSÅLD: its T and Å)
                <span className="italic uppercase tracking-wide [font-feature-settings:'swsh'_1]">
                  {t("soldOut")}
                </span>
              ) : (
                <button
                  type="button"
                  onClick={() => {
                    addToCart({
                      id: issue._id,
                      title: issue.title,
                      price: issue.price != null ? `${issue.price} SEK` : "0",
                    });
                    setDrawerOpen(true);
                  }}
                  aria-label={`${t("addToCart")}: ${issue.price != null ? `${issue.price} kr` : ""}`}
                  className="normal-case cursor-pointer underline-offset-4 hover:underline"
                >
                  {issue.price != null ? `${issue.price} kr` : t("addToCart")}
                </button>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
