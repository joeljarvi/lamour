"use client";

import { useEffect } from "react";

import { motion, AnimatePresence } from "motion/react";

import { useCart } from "@/lib/contexts/CartContext";
import { useIssues } from "@/lib/contexts/IssuesContext";

import { PLAIN } from "./ArticlesSubmenu";
import { useTranslations } from "next-intl";
import { Link } from "@/i18n/navigation";
import { issueNumberLabel, issueTitle } from "@/lib/issueTitle";

// Each part of the cart fading in on its own, dropping into place, one after
// another from the top (`order`); out together
const part = (order: number) => ({
  initial: { opacity: 0, y: -12 },
  animate: {
    opacity: 1,
    y: 0,
    transition: {
      duration: 0.35,
      delay: 0.1 + order * 0.08,
      ease: "easeOut" as const,
    },
  },
  exit: { opacity: 0, transition: { duration: 0.2 } },
});

// "Till kassan ☞" and "☜ Fortsätt handla" (and "Lägg i korg ☞" on an issue's
// page, IssuePage): the full width
export const HAND_ROW = `flex w-full cursor-pointer items-baseline justify-between gap-x-3 ${PLAIN}`;
export const HAND = "font-baskervilleNeoDisplay leading-none";

// The cart, opening right below "Korg" in the top bar (LLNav), straight on the
// page (no background): desktop on the page's columns 19-24, as the
// filters, mobile the full width. The page is blurred while it's open, and
// what's in its place fades (globals.css: data-cart)
export default function CartDrawer() {
  const t = useTranslations("Cart");
  const tNav = useTranslations("Nav");
  // Cart items for issues share the issue's id: their number and title
  const issues = useIssues();
  const { items, addToCart, decreaseQuantity, drawerOpen, setDrawerOpen } =
    useCart();

  const subtotal = items.reduce((sum, item) => {
    const numeric = parseFloat(
      item.price.replace(/[^0-9.,]/g, "").replace(",", "."),
    );
    return sum + (isNaN(numeric) ? 0 : numeric * item.quantity);
  }, 0);

  // Closed with "Korg" again, "Fortsätt handla", a click beside it, Escape,
  // scrolling down the page, or a
  // link in the top bar (LLNav). Only the visitor's own scrolling: adding an
  // issue on its page closes that page, which scrolls the grid by itself
  useEffect(() => {
    if (!drawerOpen) return;
    const root = document.documentElement;
    root.dataset.cart = "open";
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setDrawerOpen(false);
    };
    const onWheel = (e: WheelEvent) => {
      if (e.deltaY > 4 && !(e.target as Element).closest?.("[role=dialog]"))
        setDrawerOpen(false);
    };
    window.addEventListener("keydown", onKey);
    window.addEventListener("wheel", onWheel, { passive: true });
    return () => {
      root.dataset.cart = "closed";
      window.removeEventListener("keydown", onKey);
      window.removeEventListener("wheel", onWheel);
    };
  }, [drawerOpen, setDrawerOpen]);

  const total = subtotal % 1 === 0 ? subtotal : subtotal.toFixed(2);

  return (
    <AnimatePresence>
      {drawerOpen && (
        <>
          {/* Blurs the page (under the top bar, z-90, which stays sharp); a
              click beside the cart closes it */}
          <motion.div
            aria-hidden
            className="fixed inset-0 z-88 backdrop-blur-md"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.3 }}
            onClick={() => setDrawerOpen(false)}
          />

          {/* As tall as what's in it, at most to the screen's bottom (the
              items then scrolling). Its text in line with "Korg", level with
              the menu's first link */}
          <motion.div
            role="dialog"
            aria-label={tNav("cartWord")}
            className="fixed inset-x-0 top-14 z-89 flex max-h-[calc(100dvh-(--spacing(14)))] flex-col bg-transparent p-6 font-baskervilleNeoText text-2 normal-case tracking-normal text-foreground lg:top-16 lg:left-auto lg:max-h-[calc(100dvh-(--spacing(16)))] lg:w-[calc(var(--cols-6)+3rem)]"
          >
            {/* The items, scrolling (no scrollbar), the page staying (Lenis) */}
            <div
              data-lenis-prevent
              // 12px above them, for their drop (it would be cut off)
              className="-mt-3 min-h-0 overflow-y-auto overscroll-contain scrollbar-none pt-3"
            >
              {items.length === 0 ? (
                <motion.p {...part(0)}>{t("empty")}</motion.p>
              ) : (
                <ul className="flex flex-col gap-3 list-none">
                  {items.map((item, i) => {
                    const issue = issues.find((i) => i._id === item.id);
                    return (
                      // One item: the number and title (how many, when more
                      // than one), the price at the far right; under it,
                      // 12px in as the menu's lists, "Lägg till" and "Ta bort"
                      <motion.li
                        key={item.id}
                        {...part(i)}
                        className="flex flex-col"
                      >
                        <h3 className="flex items-baseline gap-x-3">
                          {issue && (
                            <span className="shrink-0">
                              {issueNumberLabel(issue, { hash: false })}.
                            </span>
                          )}
                          <span className="min-w-0 flex-1">
                            {issue ? issueTitle(issue.title) : item.title}
                            {/* A subscription: how often (e.g. "/ år") */}
                            {item.subscription &&
                              ` ${item.subscription.period}`}
                            {item.quantity > 1 && (
                              <span className="tabular-nums">
                                {" "}
                                × {item.quantity}
                              </span>
                            )}
                          </span>
                          {/* For one: "200 kr" (stored as "200 SEK") */}
                          <span className="shrink-0">
                            {item.price.replace("SEK", "kr")}
                          </span>
                        </h3>
                        <div className="flex flex-col items-start py-3 pl-3">
                          {/* One more (a subscription is always one) */}
                          {!item.subscription && (
                            <button
                              type="button"
                              onClick={() =>
                                addToCart({
                                  id: item.id,
                                  title: item.title,
                                  price: item.price,
                                })
                              }
                              aria-label={t("increase", {
                                title: item.title,
                              })}
                              className={`cursor-pointer ${PLAIN}`}
                            >
                              {t("addOne")}
                            </button>
                          )}
                          {/* One less (the last one: out of the cart) */}
                          <button
                            type="button"
                            onClick={() => decreaseQuantity(item.id)}
                            aria-label={t("decrease", {
                              title: item.title,
                            })}
                            className={`cursor-pointer ${PLAIN}`}
                          >
                            {t("removeOne")}
                          </button>
                        </div>
                      </motion.li>
                    );
                  })}
                </ul>
              )}
            </div>

            {/* Right below them: the subtotal, "Till kassan", "Fortsätt
                handla" */}
            {items.length > 0 && (
              <div className="flex shrink-0 flex-col gap-6 pt-3">
                <motion.p
                  {...part(items.length)}
                  className="flex items-baseline justify-between font-bold"
                >
                  <span>{t("subtotal")}</span>
                  <span>{total} kr</span>
                </motion.p>
                <div className="flex flex-col gap-3">
                  {/* To the checkout page (closing the cart): its label on the
                    left, a hand pointing right at the far right */}
                  <motion.div {...part(items.length + 1)}>
                    <Link
                      href="/checkout"
                      onClick={() => setDrawerOpen(false)}
                      className={HAND_ROW}
                    >
                      {t("checkout")}
                      <span aria-hidden className={HAND}>
                        ☞
                      </span>
                    </Link>
                  </motion.div>
                  {/* Closes the cart, back to the page: the opposite, a hand
                    pointing left at the far left, its label on the right */}
                  <motion.div {...part(items.length + 2)}>
                    <button
                      type="button"
                      onClick={() => setDrawerOpen(false)}
                      className={HAND_ROW}
                    >
                      <span aria-hidden className={HAND}>
                        ☜
                      </span>
                      {t("continueShopping")}
                    </button>
                  </motion.div>
                </div>
              </div>
            )}
          </motion.div>
        </>
      )}
    </AnimatePresence>
  );
}
