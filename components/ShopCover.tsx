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
import { TILE_BOX, TILE_CAPTION, TILE_IMAGE } from "@/lib/coverStyles";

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
