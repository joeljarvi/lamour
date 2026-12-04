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
import { cn } from "@/lib/utils";

// Mobile: how far (px) the page must be pulled up past its end to close
const PULL_TO_CLOSE = 120;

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
  const [detailsOpen, setDetailsOpen] = useState(false);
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
            <div className="relative pt-15 lg:pt-40 [&_*]:[font-feature-settings:normal] grid grid-cols-4 gap-x-3 gap-y-5  px-5 lg:px-10 pb-40 font-baskervilleNeoText text-1 lg:grid-cols-12 lg:grid-rows-[auto_minmax(0,1fr)] lg:gap-x-10 lg:gap-y-10 lg:h-dvh lg:items-start">
              {/* "Tillbaka": closes the page. Desktop: top left, level with
                  the cover's top (160px down); mobile: top right, level with the
                  cover (below the navbar's Korg) */}
              <button
                type="button"
                onClick={onClose}
                className="absolute top-15 right-5 z-10 cursor-pointer underline-offset-4 hover:underline lg:top-40 lg:right-auto lg:left-10"
              >
                {t("back")}
              </button>
              {/* The number, title and price, and the information below
                  them: on mobile each in its own place (contents); on
                  desktop together in cols 1–4, down both rows, at the
                  bottom left */}
              <div className="contents lg:col-start-1 lg:col-span-4 lg:row-start-1 lg:row-span-2 lg:flex lg:flex-col lg:gap-10 lg:justify-end lg:items-start lg:self-stretch lg:min-h-0">
                {/* The number and title side by side, 8px apart, the price 8px
                  below: below the cover on mobile; desktop: cols 1–4, row 1 */}
                <div className="order-2 col-start-1 col-span-4 flex flex-col gap-5 lg:order-none lg:col-start-1 lg:col-span-4 lg:row-start-1">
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
                <div className="order-3 col-start-1 col-span-4 mt-5 flex flex-col items-start gap-10 lg:mt-0 lg:order-none lg:pb-0 lg:col-start-1 lg:col-span-4 lg:row-start-2 lg:min-h-0 lg:self-stretch lg:overflow-hidden">
                  {/* The description and product details scroll on their own
                    (desktop), between the price row and "Lägg i korg", which
                    stay put */}
                  <div className="flex w-full flex-col items-start gap-6 lg:min-h-0 lg:shrink lg:overflow-y-auto scrollbar-none">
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

                  {/* "Lägg i korg": at the bottom of the column (desktop),
                    along the screen's bottom (mobile) */}
                  <Button
                    variant="primary"
                    size="pill"
                    disabled={soldOut}
                    onClick={handleAddToCart}
                    className="fixed bottom-3 inset-x-3 z-10 h-10 w-auto bg-primary text-secondary lg:static lg:mt-14 lg:w-full"
                  >
                    {soldOut ? t("soldOut") : t("addToCart")}
                  </Button>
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
                  "order-1 col-start-1 col-span-3 aspect-3/4 bg-background  lg:order-none lg:col-start-6 lg:col-span-5 lg:row-start-1 lg:row-span-2 lg:aspect-auto lg:h-full lg:self-stretch lg:items-start lg:pt-0",
                )}
              >
                {issue.cover?.asset && (
                  <Image
                    src={urlFor(issue.cover).width(1600).url()}
                    alt={issue.cover.alt ?? issueTitle(issue.title)}
                    width={1600}
                    height={2200}
                    sizes="(min-width: 1024px) 33vw, 100vw"
                    className={cn(
                      COVER_IN_BOX,
                      "lg:w-full lg:h-auto lg:max-w-full lg:max-h-full lg:object-contain lg:object-top",
                    )}
                    priority
                  />
                )}
              </div>
            </div>
          </motion.div>
        </motion.aside>
      )}
    </AnimatePresence>
  );
}
