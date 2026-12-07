"use client";

import Image from "next/image";
import {
  motion,
  AnimatePresence,
  animate,
  useMotionValue,
  useTransform,
} from "motion/react";
import { useEffect, useRef, useState } from "react";
import { useTranslations } from "next-intl";
import { urlFor } from "@/lib/sanity/image";
import { useCart } from "@/lib/contexts/CartContext";
import { type Issue } from "@/lib/contexts/IssuesContext";
import { issueNumberLabel, issueTitle } from "@/lib/issueTitle";
import { splitNames } from "@/lib/splitNames";
import SanityPortableText from "@/components/SanityPortableText";
import { Button } from "./ui/button";
import { useProductInfo } from "./IssueInfo";
import { COVER_BOX, COVER_IN_BOX } from "./ShopCover";
import { PDP_CLOSE } from "@/lib/pdpEvents";
import { cn } from "@/lib/utils";

// Mobile: how far (px) the page must be pulled up past its end to close
const PULL_TO_CLOSE = 120;

// The previews' places at the least (the empty ones grey squares)
const PREVIEW_SLOTS = 4;

// An issue as a full-screen page over the shop (opened as a modal from the
// shop, or on its own at /shop/[slug]): on desktop a 12-column grid, the
// number, title, cover and information side by side. Slides up from the
// bottom

export default function IssuePage({
  issue: openedIssue,
  onClose,
  onExited,
}: {
  issue: Issue | null;
  onClose: () => void;
  // Called once the page has finished sliding out
  onExited?: () => void;
}) {
  const t = useTranslations("Issue");
  const tCart = useTranslations("Cart");
  const { addToCart } = useCart();
  const scrollRef = useRef<HTMLDivElement>(null);
  // Another issue picked from the titles list, shown in place of the one
  // opened (the page stays open; the address follows along). Forgotten when
  // the page closes or another issue is opened from outside
  const [picked, setPicked] = useState<Issue | null>(null);
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setPicked(null);
  }, [openedIssue?._id]);
  const issue = openedIssue ? (picked ?? openedIssue) : null;
  const issueId = issue?._id;
  // While open: marked on <html> (data-pdp), so the navbar turns
  // transparent over it
  const isOpen = !!openedIssue;
  useEffect(() => {
    if (!isOpen) return;
    const root = document.documentElement;
    root.setAttribute("data-pdp", "");
    // How far the issue page is scrolled (--pdp-scroll on <html>): the
    // navbar, at the top of the screen over it, moves up by as much, as if
    // it sat at the top of the issue page (scrolling away with it)
    const box = scrollRef.current;
    const onScroll = () =>
      root.style.setProperty("--pdp-scroll", `${box?.scrollTop ?? 0}px`);
    onScroll();
    box?.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      box?.removeEventListener("scroll", onScroll);
      root.removeAttribute("data-pdp");
      root.style.removeProperty("--pdp-scroll");
    };
  }, [isOpen]);

  // Mobile: swipe up past the end to close. Once scrolled to the bottom,
  // pulling further up drags the content after the finger (at half speed,
  // rubber-band style); letting go more than PULL_TO_CLOSE px up slides it
  // away and closes it (upwards), less springs it back
  const pull = useMotionValue(0);
  const pullOpacity = useTransform(pull, [-300, 0], [0.4, 1]);
  const [exitUp, setExitUp] = useState(false);
  const touchStartY = useRef<number | null>(null);
  function atBottom() {
    const el = scrollRef.current;
    return !!el && el.scrollTop + el.clientHeight >= el.scrollHeight - 1;
  }
  function onTouchStart(e: React.TouchEvent) {
    setExitUp(false);
    touchStartY.current = atBottom() ? e.touches[0].clientY : null;
  }
  function onTouchMove(e: React.TouchEvent) {
    if (touchStartY.current === null) {
      if (atBottom()) touchStartY.current = e.touches[0].clientY;
      return;
    }
    const delta = e.touches[0].clientY - touchStartY.current;
    pull.set(Math.min(0, delta) * 0.5);
  }
  function onTouchEnd() {
    touchStartY.current = null;
    if (pull.get() < -PULL_TO_CLOSE) {
      setExitUp(true);
      animate(pull, -window.innerHeight, {
        duration: 0.3,
        ease: "easeIn",
      }).then(onClose);
    } else {
      animate(pull, 0, { type: "spring", stiffness: 400, damping: 35 });
    }
  }
  // Another issue starts back at the top, and a page closed by swiping up
  // starts back in place when reopened
  useEffect(() => {
    scrollRef.current?.scrollTo({ top: 0 });
    pull.set(0);
  }, [issueId, pull]);

  // The nav's "Tillbaka" (desktop): closes the page
  useEffect(() => {
    window.addEventListener(PDP_CLOSE, onClose);
    return () => window.removeEventListener(PDP_CLOSE, onClose);
  }, [onClose]);

  function handleAddToCart() {
    if (!issue) return;
    addToCart({
      id: issue._id,
      title: issue.title,
      price: issue.price != null ? `${issue.price} SEK` : "0",
    });
    onClose();
  }

  const soldOut = issue?.inStock === false;
  // "Produktdetaljer" open; closed again for another issue
  // The image shown large in the cover's place, per issue (opening another
  // issue starts at its cover): the cover first, then the preview images
  const [shown, setShown] = useState<{ id: string; index: number } | null>(
    null,
  );
  const [detailsOpen, setDetailsOpen] = useState(false);
  // The description's scroll container scrolled down (its top fade shown)
  const [infoScrolled, setInfoScrolled] = useState(false);
  // Every image the product has (those with a file): the cover, the
  // product image, the preview images, then the hero's image (a video
  // hero: its poster). Each keyed for the previews below
  type PdpImage = { _key: string; asset?: unknown; alt?: string };
  const hero = issue?.heroMedia;
  const heroImage = hero?.mediaType === "video" ? hero.poster : hero?.image;
  const images: PdpImage[] = issue
    ? [
        ...(issue.cover?.asset ? [{ ...issue.cover, _key: "cover" }] : []),
        ...(issue.productImage?.asset
          ? [{ ...issue.productImage, _key: "product" }]
          : []),
        ...(issue.previewImages?.filter((img) => img.asset) ?? []),
        ...(heroImage?.asset ? [{ ...heroImage, _key: "hero" }] : []),
      ]
    : [];
  const shownIndex =
    issue && shown?.id === issue._id
      ? Math.min(shown.index, images.length - 1)
      : 0;
  const mainImage = images[shownIndex];
  // "Leveransinfo" open; closed again for another issue too
  const [deliveryOpen, setDeliveryOpen] = useState(false);
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setDetailsOpen(false);
    setDeliveryOpen(false);
  }, [issueId]);
  const productInfo = useProductInfo(issue);
  const contributors = splitNames(issue?.contributors);
  const editors = splitNames(issue?.editors);
  // Credits, one field per role (e.g. "Omslag"), its names one per line,
  // in the order they first appear; credits without a role under "Credits"
  const creditRows: { label: string; names: string[] }[] = [];
  for (const c of issue?.credits?.filter((c) => c.name) ?? []) {
    const label = c.role?.trim() || t("credits");
    const row = creditRows.find((r) => r.label === label);
    if (row) row.names.push(c.name!);
    else creditRows.push({ label, names: [c.name!] });
  }

  return (
    <AnimatePresence onExitComplete={onExited}>
      {issue && (
        <motion.aside
          key="issue-page"
          aria-label={issueTitle(issue.title)}
          aria-modal="true"
          role="dialog"
          // Below the navbar (z-90), which stays visible over it; the cart
          // (z-100) above both
          className="fixed inset-0 z-85 w-full bg-background flex flex-col"
          // Revealed from the top down, once the navbar (above it) is
          // showing
          initial={{ clipPath: "inset(0% 0% 100% 0%)", y: 0 }}
          animate={{
            clipPath: "inset(0% 0% 0% 0%)",
            y: 0,
            transition: {
              duration: 0.6,
              ease: [0.65, 0, 0.35, 1],
              delay: 0.25,
            },
          }}
          // Closed by swiping up: leave upwards; otherwise slide down
          exit={{ y: exitUp ? "-100%" : "100%" }}
          transition={{ duration: 0.35, ease: "easeInOut" }}
        >
          <motion.div
            ref={scrollRef}
            style={{ y: pull, opacity: pullOpacity }}
            onTouchStart={onTouchStart}
            onTouchMove={onTouchMove}
            onTouchEnd={onTouchEnd}
            onTouchCancel={onTouchEnd}
            className="relative flex-1 min-h-0 overflow-y-auto"
          >
            {/* Mobile: four columns: the cover (cols 1–3), the number and
                title (8px apart) below it, the price right below them, 40px
                on the description and product details (cols 1–4), "Lägg i
                korg" fixed along the screen's bottom; then the other
                titles.
                Desktop, as a series' hero: a 12-column grid (12px apart,
                20px in), two rows: the first h-20 (80px), the second the
                rest.
                  row 1: "❦ Nummer" (col 1), the number and title (cols
                         3–5), "Andra titlar" (col 11)
                  row 2: the price and the information (cols 3–5), the
                         other titles (cols 11–12)
                and the cover in cols 7–9 down both rows
                and the cover in cols 5–8 down both rows. Stacked on
                mobile */}
            <div className="relative pt-15 lg:pt-40 [&_*]:[font-feature-settings:normal] grid grid-cols-4 gap-x-3 gap-y-5  px-5 lg:px-10 pb-40 lg:pb-10 font-baskervilleNeoText text-1 lg:grid-cols-12 lg:grid-rows-[auto_minmax(0,1fr)] lg:gap-x-10 lg:gap-y-10 lg:h-dvh lg:items-start">
              {/* "Tillbaka": closes the page. Desktop: in the nav, below
                  its links (PDP_CLOSE); mobile: top right, level with the
                  cover (below the navbar's Korg) */}
              <button
                type="button"
                onClick={onClose}
                className="absolute top-15 right-5 z-10 cursor-pointer underline-offset-4 hover:underline lg:hidden"
              >
                {t("back")}
              </button>
              {/* The number, title and price, and the information below
                  them: on mobile each in its own place (contents); on
                  desktop together in cols 9–12, down both rows, at the
                  bottom right, right-aligned (the cover in cols 5–8 beside
                  them) */}
              <div className="contents lg:col-start-9 lg:col-span-4 lg:row-start-1 lg:row-span-2 lg:flex lg:flex-col lg:gap-10 lg:justify-end lg:items-end lg:text-right lg:self-stretch lg:min-h-0">
                {/* The number and title side by side, 8px apart, the price 8px
                  below: below the cover on mobile; desktop: cols 9–12, row 1 */}
                <div className="order-2 col-start-1 col-span-4 flex flex-col gap-2 lg:w-full lg:items-start lg:text-left lg:order-none lg:col-start-9 lg:col-span-4 lg:row-start-1">
                  <div className="flex items-baseline gap-x-2">
                    <p>{issueNumberLabel(issue)}</p>
                    <h1>{issueTitle(issue.title)}</h1>
                  </div>
                  {/* The price, 8px below */}
                  <p>
                    {soldOut
                      ? t("soldOut")
                      : issue.price != null
                        ? `${issue.price} SEK`
                        : null}
                  </p>
                </div>

                {/* Desktop: cols 1–4, row 2, down to the bottom (the
                  description and details scrolling themselves if taller),
                  "Lägg i korg" at its bottom. Mobile: in the flow, the
                  button fixed along the screen's bottom */}
                <div className="order-3 col-start-1 col-span-4 mt-5 flex flex-col items-start gap-10 lg:items-end lg:mt-0 lg:order-none lg:pb-0 lg:col-start-9 lg:col-span-4 lg:row-start-2 lg:min-h-0 lg:self-stretch lg:overflow-hidden">
                  {/* The description and product details scroll on their own
                    (desktop), between the price row and "Lägg i korg", which
                    stay put */}
                  {/* Its top and bottom edges fade (desktop): background to transparent, 24px,
                    over the text; the top one only once scrolled. The text
                    starts 40px down (the top fade's 24px + its -8px margin
                    + the gap); the bottom fade's margin takes back its
                    height and the gap */}
                  <div
                    onScroll={(e) =>
                      setInfoScrolled(e.currentTarget.scrollTop > 0)
                    }
                    data-scrolled={infoScrolled || undefined}
                    className="flex w-full flex-col items-start gap-6 lg:items-end lg:min-h-0 lg:shrink lg:overflow-y-auto scrollbar-none before:hidden lg:before:block before:sticky before:top-0 before:z-10 before:w-full before:h-6 before:-mb-2 before:opacity-0 before:transition-opacity data-[scrolled]:before:opacity-100 before:shrink-0 before:pointer-events-none before:bg-linear-to-b before:from-background before:to-transparent after:hidden lg:after:block after:sticky after:bottom-0 after:z-10 after:w-full after:h-6 after:-mt-12 after:shrink-0 after:pointer-events-none after:bg-linear-to-t after:from-background after:to-transparent">
                    {issue.description && (
                      <div className="text-1 font-baskervilleNeoText flex flex-col [&_p]:hyphens-auto [&_p]:text-1">
                        <SanityPortableText value={issue.description} />
                      </div>
                    )}

                    {/* "Produktdetaljer": shows and hides the details (year,
                      format, pages, ISBN…, editors, contributors, credits) */}
                    <div className="flex w-full flex-col border-y pt-3 pb-3">
                      <button
                        type="button"
                        onClick={() => setDetailsOpen((v) => !v)}
                        aria-expanded={detailsOpen}
                        className="flex w-full cursor-pointer items-baseline justify-between text-left"
                      >
                        <span>{t("productDetails")}</span>
                        <span aria-hidden>{detailsOpen ? "−" : "+"}</span>
                      </button>
                      <AnimatePresence initial={false}>
                        {detailsOpen && (
                          <motion.div
                            key="details"
                            initial={{ height: 0, opacity: 0 }}
                            animate={{ height: "auto", opacity: 1 }}
                            exit={{ height: 0, opacity: 0 }}
                            transition={{ duration: 0.3, ease: "easeInOut" }}
                            className="overflow-hidden"
                          >
                            <dl className="flex flex-col gap-3 pt-10">
                              {[
                                ...productInfo.map((r) => ({
                                  label: r.label,
                                  values: [r.value],
                                })),
                                ...(editors.length > 0
                                  ? [{ label: t("editors"), values: editors }]
                                  : []),
                                ...(contributors.length > 0
                                  ? [
                                      {
                                        label: t("contributors"),
                                        values: contributors,
                                      },
                                    ]
                                  : []),
                                ...creditRows.map((r) => ({
                                  label: r.label,
                                  values: r.names,
                                })),
                              ].map((row) => (
                                <div
                                  key={row.label}
                                  className="grid grid-cols-4 gap-x-3"
                                >
                                  <dt className="col-span-1 text-neutral-600">
                                    {row.label}
                                  </dt>
                                  <dd className="col-span-3">
                                    {row.values.map((v) => (
                                      <span key={v} className="block">
                                        {v}
                                      </span>
                                    ))}
                                  </dd>
                                </div>
                              ))}
                            </dl>
                          </motion.div>
                        )}
                      </AnimatePresence>
                    </div>
                    {/* "Leveransinfo": shows and hides the delivery info
                      (placeholder for now), below the product details, as
                      that toggle; its line on the bottom (the top one is the
                      details' bottom line) */}
                    <div className="-mt-6 flex w-full flex-col border-b pt-3 pb-3">
                      <button
                        type="button"
                        onClick={() => setDeliveryOpen((v) => !v)}
                        aria-expanded={deliveryOpen}
                        className="flex w-full cursor-pointer items-baseline justify-between text-left"
                      >
                        <span>{t("deliveryInfo")}</span>
                        <span aria-hidden>{deliveryOpen ? "−" : "+"}</span>
                      </button>
                      <AnimatePresence initial={false}>
                        {deliveryOpen && (
                          <motion.div
                            key="delivery"
                            initial={{ height: 0, opacity: 0 }}
                            animate={{ height: "auto", opacity: 1 }}
                            exit={{ height: 0, opacity: 0 }}
                            transition={{ duration: 0.3, ease: "easeInOut" }}
                            className="overflow-hidden"
                          >
                            {/* Placeholder text */}
                            <div className="flex flex-col gap-3 pt-10">
                              <p>
                                Skickas inom 2–4 arbetsdagar med PostNord. Fri
                                frakt inom Sverige vid köp över 500 SEK.
                              </p>
                              <p>
                                Till övriga Europa och resten av världen
                                tillkommer porto, som visas i kassan.
                              </p>
                              <p>
                                Frågor om din beställning? Skriv till
                                order@lamourlamort.se.
                              </p>
                            </div>
                          </motion.div>
                        )}
                      </AnimatePresence>
                    </div>
                  </div>

                  {/* "Lägg i korg": at the bottom right of the column, as wide
                    as its text (desktop); along the screen's bottom
                    (mobile) */}
                  {/* Desktop: "Fortsätt handla" (closes the page, back to
                    the shop) beside it, to its left */}
                  <div className="contents lg:flex lg:self-end lg:gap-2">
                    <Button
                      variant="default"
                      size="pill"
                      onClick={onClose}
                      className="hidden h-10 border border-primary text-primary lg:inline-flex lg:px-5"
                    >
                      {tCart("continueShopping")}
                    </Button>
                    <Button
                      variant="primary"
                      size="pill"
                      disabled={soldOut}
                      onClick={handleAddToCart}
                      className="fixed bottom-3 inset-x-3 z-10 h-10 w-auto bg-primary text-secondary lg:static lg:w-auto lg:px-5"
                    >
                      {soldOut ? t("soldOut") : t("addToCart")}
                    </Button>
                  </div>
                </div>
              </div>

              {/* The cover in a box as in the shop (ShopCover's), 3:4 on
                mobile; on desktop cols 6–10 down both rows, the cover its
                full width, its height its own (shrunk to fit if taller),
                at the top of the box 20px down, so one cover doesn't
                scroll */}
              <div
                className={cn(
                  COVER_BOX,
                  // Its shape the cover's own (no fixed ratio). Desktop: as
                  // tall as the page area (both rows), the cover filling
                  // that height, its width following
                  "order-1 col-start-1 col-span-3 aspect-auto h-auto bg-background lg:order-none lg:col-start-5 lg:col-span-4 lg:row-start-1 lg:row-span-2 lg:h-full lg:self-stretch lg:items-start lg:overflow-visible lg:pt-0",
                )}
              >
                {mainImage?.asset ? (
                  <Image
                    key={mainImage._key}
                    src={urlFor(mainImage).width(1600).url()}
                    alt={mainImage.alt ?? issueTitle(issue.title)}
                    width={1600}
                    height={2200}
                    sizes="(min-width: 1024px) 33vw, 100vw"
                    className={cn(
                      COVER_IN_BOX,
                      // Mobile: the box's full width, its height following.
                      // Desktop: the box's full height, its width following
                      // (the image's own ratio, nothing cut)
                      "w-full h-auto max-w-full object-contain lg:h-full lg:w-auto lg:max-w-full",
                    )}
                    priority
                  />
                ) : null}
              </div>

              {/* More than one image: small square previews, bottom left
                  (desktop: cols 1–4, at the bottom of the page area; mobile:
                  below the cover). Clicking one shows it in the cover's place */}
              <ul className="order-1 col-start-1 col-span-4 flex flex-wrap gap-5 list-none lg:order-none lg:col-start-1 lg:col-span-4 lg:row-start-1 lg:row-span-2 lg:self-end">
                {images.map((img, i) => (
                  <li key={img._key}>
                    <button
                      type="button"
                      onClick={() => setShown({ id: issue._id, index: i })}
                      aria-pressed={i === shownIndex}
                      aria-label={img.alt ?? issueTitle(issue.title)}
                      className="block size-14 aspect-square cursor-pointer overflow-hidden bg-neutral-300 transition-opacity hover:opacity-50 aria-pressed:outline aria-pressed:outline-1 aria-pressed:outline-foreground aria-pressed:outline-offset-2"
                    >
                      <Image
                        src={urlFor(img)
                          .width(160)
                          .height(160)
                          .fit("crop")
                          .url()}
                        alt=""
                        width={160}
                        height={160}
                        sizes="56px"
                        className="size-full object-cover"
                      />
                    </button>
                  </li>
                ))}
                {/* Empty places up to four: grey squares */}
                {Array.from(
                  { length: Math.max(0, PREVIEW_SLOTS - images.length) },
                  (_, i) => (
                    <li
                      key={`empty-${i}`}
                      aria-hidden
                      className="size-14 aspect-square bg-neutral-300"
                    />
                  ),
                )}
              </ul>
            </div>
          </motion.div>
        </motion.aside>
      )}
    </AnimatePresence>
  );
}
