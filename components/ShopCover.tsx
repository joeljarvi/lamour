"use client";

import { cn } from "@/lib/utils";
import Ticker from "./Ticker";
import Image from "next/image";
import { useTranslations } from "next-intl";
import { Link } from "@/i18n/navigation";
import type { Issue } from "@/lib/contexts/IssuesContext";
import { urlFor } from "@/lib/sanity/image";
import { COVER_IMAGE_SIZES, useCoverSize } from "@/lib/coverSize";
import { useCart } from "@/lib/contexts/CartContext";
import { issueNumberLabel, issueTitle, issueTitleCase } from "@/lib/issueTitle";

// One issue in the shop: its cover (linking to the issue's page), then its number + title, and the
// price below the number; sold out issues say so instead

// The cover styles live in lib/coverStyles (shared with server pages)
import {
  BOX_LOOK,
  COVER_BOX,
  IMAGE_LOOK,
  TILE_BOX,
  TILE_CAPTION,
  TILE_IMAGE,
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

// An issue's image box on its page (IssuePage; in the shop's grid:
// TILE_BOX): the full
// width, a square on BOX_LOOK's grey (desktop: 3:4), the cover 24px in
// (mobile 12px). The border is always there, only see-through, so nothing
// moves when it's coloured. Not clipped, so the covers' shadows show at the
// edges
export const ISSUE_BOX = cn(
  COVER_BOX,
  BOX_LOOK,
  "w-full overflow-visible border border-transparent p-3 lg:aspect-3/4 lg:p-6",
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
  const size = useCoverSize();
  const soldOut = issue.inStock === false;

  return (
    // The cover in its box, then the caption below it
    <div className={`group flex flex-col w-auto ${className ?? ""}`}>
      <Link
        href={`/shop/${issue.slug.current}`}
        scroll={false}
        aria-label={issueTitle(issue.title)}
        // Its box (TILE_BOX)
        className={TILE_BOX}
      >
        {issue.cover?.asset && (
          <Image
            src={urlFor(issue.cover).width(1200).url()}
            alt={issue.cover.alt ?? issueTitle(issue.title)}
            width={1200}
            height={1600}
            sizes={COVER_IMAGE_SIZES[size]}
            className={cn(
              TILE_IMAGE,
              // Sold out: faded and blurred (8px)
              soldOut && "opacity-30 blur-sm",
            )}
          />
        )}
      </Link>

      {/* The caption under the cover (TILE_CAPTION), centred */}
      <div
        className={cn(
          TILE_CAPTION,
          "flex flex-col items-center text-center",
          // Sold out: faded, as the cover
          soldOut && "opacity-50",
        )}
      >
        {/* In bold: the number, then the title on one line (scrolling as a ticker if
            it's longer than the space left) */}
        <div className="flex w-full min-w-0 items-baseline justify-center gap-x-2 font-bold">
          {/* "20." before the title ("20. Resenärer") */}
          <span className="shrink-0">
            {issueNumberLabel(issue, { hash: false })}.
          </span>
          <h3 className="min-w-0">
            <Ticker
              text={issueTitleCase(issue.title)}
              className="font-baskervilleNeoText text-2"
            />
          </h3>
        </div>
        {/* Right below the number: the price, adding the issue to the cart (and
            opening it) when clicked, or "SLUTSÅLD" (in capitals: Baskerville
            Neo's swashes are on capitals only) */}
        {soldOut ? (
          <p className="text-1 italic uppercase tracking-wide text-primary [font-feature-settings:'swsh'_1]">
            {t("soldOut")}
          </p>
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
            aria-label={`${t("addToCart")}: ${issueTitleCase(issue.title)}${issue.price != null ? `, ${issue.price} kr` : ""}`}
            className="cursor-pointer text-1 text-primary underline-offset-4 hover:underline"
          >
            {issue.price != null ? `${issue.price} kr` : t("addToCart")}
          </button>
        )}
      </div>
    </div>
  );
}
