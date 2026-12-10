"use client";

import { useState, useEffect, useRef } from "react";
import { useTranslations } from "next-intl";

import {
  motion,
  AnimatePresence,
  useScroll,
  useMotionValueEvent,
} from "motion/react";
import { useCart } from "@/lib/contexts/CartContext";

import { Link, usePathname } from "@/i18n/navigation";
import { cn } from "@/lib/utils";
import { Button } from "./ui/button";
import { Heading, SLOT_EVENT } from "./ArticlesSubmenu";
import { useShopFilter } from "@/lib/shopFilter";
import { useArticleSearch } from "@/lib/articleSearch";
import {
  ArticleNavSubmenu,
  ArticlesNavSubmenu,
  ShopSubmenu,
  SubscribeSubmenu,
  type NavPlan,
} from "./NavSubmenu";
import { GRID_ID, GRID_PATH } from "@/lib/gridPath";
import { HERO_PATHS, type HeroPageKey } from "@/lib/heroDefaults";
import { useMenuStagger } from "@/lib/useMenuStagger";
import { LOGO_AT, NAV_AT, WORD_FADE, WORD_STAGGER } from "@/lib/introTiming";

// Types `fullText` out letter by letter from nothing (on load), and while
// `collapsed` deletes back to its first `keep` letters (typing the rest
// out again when it's no longer collapsed)
function useTypingAnimation(
  fullText: string,
  collapsed: boolean,
  speed = 70,
  keep = 1,
) {
  const [text, setText] = useState("");
  useEffect(() => {
    const target = collapsed ? fullText.slice(0, keep) : fullText;
    if (text === target) return;
    const timer = setTimeout(() => {
      setText((prev) =>
        prev.length < target.length
          ? fullText.slice(0, prev.length + 1)
          : prev.slice(0, -1),
      );
    }, speed);
    return () => clearTimeout(timer);
  }, [text, collapsed, fullText, speed, keep]);
  return text;
}

// Links also match their sub-pages. "/" is the shop, so it matches the home
// page and the issue pages under /shop/
function isActive(pathname: string, href: string) {
  return href === "/"
    ? pathname === "/" || pathname.startsWith("/shop/")
    : pathname === href || pathname.startsWith(`${href}/`);
}

// The navbar's text colour: dark (text-foreground) everywhere, top of the
// page included; light only on mobile while the menu is open (the
// full-screen menu is dark)
function navText(navOpen: boolean) {
  return [
    "[&_a]:transition-colors [&_button]:transition-colors [&_a]:duration-300 [&_button]:duration-300",
    "[&_a]:text-foreground [&_button]:text-foreground",
    navOpen
      ? "max-lg:[&_a]:text-background max-lg:[&_button]:text-background"
      : "",
  ].join(" ");
}

const ITEM_VARIANTS = {
  hidden: { opacity: 0, y: -6 },
  visible: { opacity: 1, y: 0, transition: { duration: 0.3, ease: "easeOut" } },
} as const;

// On the home page's first load the navbar appears word by word, left to
// right, in two parts (lib/introTiming): first its title (LOGO_AT, before
// the intro card's tagline), then, once the intro card has finished, the
// rest (NAV_AT). `order` is the word's place in its part (`at`, NAV_AT by
// default). Elsewhere, or when it's off, the text shows at once
function Reveal({
  on,
  order,
  at = NAV_AT,
  children,
}: {
  on: boolean;
  order: number;
  at?: number;
  children: React.ReactNode;
}) {
  if (!on) return <>{children}</>;
  return (
    <motion.span
      className="inline-block whitespace-pre"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      transition={{ duration: WORD_FADE, delay: at + order * WORD_STAGGER }}
    >
      {children}
    </motion.span>
  );
}

// The navbar's name, as text
function NavLogo() {
  // "L'Amour — La Mort" as text in Baskerville Neo Text (the button around
  // it sets its size and case)
  return (
    <span className="block whitespace-nowrap font-baskervilleNeoText">
      L&apos;Amour — La Mort
    </span>
  );
}

/* ─── NAV LINKS ─── */

// The nav links in a column (the menu's contents, on desktop below "Meny"
// in the bar, on mobile on the dark full-screen menu): Baskerville Neo
// Text, text-sm, normal case; the pointing hand (☜) on hover and for the
// current page; fading in one after another. A click closes the menu
// The desktop bar's buttons: text-2, normal case, no padding or fixed height
const NAV_BTN =
  "h-auto lg:h-auto flex items-baseline px-0 font-baskervilleNeoText text-2 normal-case tracking-normal whitespace-nowrap";

// The main menu, always at the top of the menu; the current page's submenu
// opens below all three. (Logging in, "Om LL", "Kassa"… are at the bottom
// of the page: Footer)
const PAGES = [
  { key: "shop", href: "/" },
  { key: "articles", href: "/articles" },
  { key: "subscribe", href: "/subscribe" },
] as const;

function NavLinks({
  pathname,
  close,
  handOpen = true,
  onHand,
  linkVariant = "link",
  linkClassName,
  listClassName = "flex flex-row items-start list-none pt-3 pb-3",
}: {
  // The list's layout (default: a column)
  listClassName?: string;
  pathname: string;
  close: () => void;
  // The links' Button variant ("Link": the desktop nav's, blue shadow)
  linkVariant?: "link" | "Link" | "LLButton" | "LLButtonLeft";
  // Extra classes for each link (merged over the defaults)
  linkClassName?: string;
  // Given (desktop): the current page's pointing hand (☜) a button,
  // folding its submenu away and back (handOpen: shown)
  handOpen?: boolean;
  onHand?: () => void;
}) {
  const t = useTranslations("Nav");
  return (
    <motion.ul
      key="desktop-links"
      className={listClassName}
      initial="hidden"
      animate="visible"
      exit="hidden"
      variants={{
        hidden: {
          transition: {
            staggerChildren: 0.04,
            staggerDirection: -1,
          },
        },
        visible: { transition: { staggerChildren: 0.06 } },
      }}
    >
      {PAGES.map(({ key, href }) => {
        const label = t(key);
        const here = isActive(pathname, href);
        // The current page's hand as a button (its submenu folding)
        const hand = here && onHand && linkVariant === "LLButtonLeft";
        return (
          <motion.li
            key={label}
            variants={ITEM_VARIANTS}
            className={hand ? "relative" : undefined}
          >
            <Button
              variant={linkVariant}
              size="xs"
              // pStyle on mobile and desktop
              className={cn(
                "w-auto h-12 lg:h-12 flex items-center lg:items-baseline px-0 font-baskervilleNeoText text-2 uppercase tracking-wider whitespace-nowrap",
                linkVariant !== "LLButtonLeft" && "after:content-none",
                linkClassName,
                // Its hand is the button below instead
                hand && "after:content-none",
              )}
              asChild
            >
              <Link
                // "Affären": the grid, past the hero (GridAddress scrolls
                // there; on the page already, the click does)
                {...(key === "shop"
                  ? { href: GRID_PATH, scroll: false }
                  : { href })}
                aria-current={here ? "page" : undefined}
                onClick={() => {
                  close();
                  if (key === "shop")
                    document
                      .getElementById(GRID_ID)
                      ?.scrollIntoView({ behavior: "smooth" });
                }}
              >
                {label}
              </Link>
            </Button>
            {/* The hand, where the link's own would be (the far right,
                20px in), the links' size (text-2) and line, so level with
                the text: a click folds the submenu away (or back). Hidden
                while another page's link is hovered (its hand shows
                there) */}
            {hand && (
              <button
                type="button"
                onClick={onHand}
                aria-expanded={handOpen}
                aria-label={label}
                className="absolute top-0 right-5 flex items-baseline cursor-pointer font-baskervilleNeoDisplay text-2 transition-opacity group-has-[>li>a:not([aria-current=page]):hover]/nav:opacity-0"
              >
                <span aria-hidden>☜</span>
              </button>
            )}
          </motion.li>
        );
      })}
    </motion.ul>
  );
}

/* ─── MAIN NAV ─── */

// The home page with its hero: the menu and "Korg" at the top of the grid, below
// the hero (PageHero: 150vh tall, it has the logo): moving up with the page
// as it scrolls (--nav-scroll) until they're at the screen's top, staying
// there. (Banner hidden: with it, max(2rem,…), and the menu's max height
// 100dvh-2rem)
const HERO_DROP = "translate-y-[max(0px,calc(150vh-var(--nav-scroll,0px)))]";

export default function LLNav({
  plans = [],
  heroes,
}: {
  plans?: NavPlan[];
  // The pages with their hero on (PageHero): on the home page the menu and
  // "Korg" start below it; otherwise they're at the top from the start
  heroes?: Partial<Record<HeroPageKey, boolean>>;
}) {
  const pathname = usePathname();
  const [navOpen, setNavOpen] = useState(false);
  // Closed on moving to another page (a submenu's link, on mobile)
  const [navPath, setNavPath] = useState(pathname);
  // The desktop menu's submenu folded away (its hand clicked); open again
  // on moving to another page
  const [submenuShut, setSubmenuShut] = useState(false);
  // Desktop: the vertical menu folded away under "Meny": by its "−"
  const [menuShut, setMenuShut] = useState(false);
  const menuRef = useRef<HTMLElement>(null);
  // Its rows one after another; opening, the page's own submenu finds its
  // place in it again
  useMenuStagger(menuRef, menuShut, () =>
    window.dispatchEvent(new Event(SLOT_EVENT)),
  );
  // A search opened (the submenu's "Sök"): the mobile menu closes, showing
  // its field above the grid
  const shopSearch = useShopFilter().searchOpen;
  const articleSearch = useArticleSearch().open;
  const [searchSeen, setSearchSeen] = useState(false);
  const searching = shopSearch || articleSearch;
  if (searching !== searchSeen) {
    setSearchSeen(searching);
    if (searching) setNavOpen(false);
  }
  if (navPath !== pathname) {
    setNavPath(pathname);
    setNavOpen(false);
    setSubmenuShut(false);
  }
  const { totalItems, drawerOpen, setDrawerOpen } = useCart();
  const t = useTranslations("Nav");

  const [scrolled, setScrolled] = useState(false);
  // The page's scroll (motion's useScroll): whether scrolled at all
  const { scrollY } = useScroll();
  const onScroll = (y: number) => {
    setScrolled(y > 0);
    // For a hero page's bar (HERO_DROP)
    document.documentElement.style.setProperty(
      "--nav-scroll",
      `${Math.max(0, y)}px`,
    );
  };
  useMotionValueEvent(scrollY, "change", onScroll);
  // Once on load (a page opened already scrolled)
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    onScroll(window.scrollY);
  }, [pathname]);

  // The navbar's height, as --nav-h on the page (desktop), so sticky
  // parts below it (the latest issue's cover and title, the issue page's
  // cover…) move down while the menu's links make it taller
  // The page's width, the window's less its scrollbar, as --page-w (the
  // columns' widths, globals.css: 100vw would count the scrollbar, and
  // the grids would be off the navbar's "|" by a quarter of it)
  useEffect(() => {
    const root = document.documentElement;
    const set = () =>
      root.style.setProperty("--page-w", `${root.clientWidth}px`);
    set();
    const observer = new ResizeObserver(set);
    observer.observe(root);
    return () => observer.disconnect();
  }, []);
  const barRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const bar = barRef.current;
    if (!bar) return;
    const root = document.documentElement;
    const observer = new ResizeObserver(() => {
      const desktop = window.matchMedia("(min-width: 1024px)").matches;
      root.style.setProperty(
        "--nav-h",
        desktop ? `${bar.getBoundingClientRect().height}px` : "0px",
      );
    });
    observer.observe(bar);
    return () => {
      observer.disconnect();
      root.style.removeProperty("--nav-h");
    };
  }, []);

  // Word-by-word reveal: only when the site opens on the home page (the
  // nav stays mounted while navigating, so it plays once)
  const [intro] = useState(() => pathname === "/");

  // Mobile logo: typed out on load; scrolled, typed back to "L'—L"
  const lamourText = useTypingAnimation("L'Amour", scrolled, 70, 2);
  const lamortText = useTypingAnimation("La Mort", scrolled, 70, 1);

  // Not in the studio. On an article (/articles/<slug>; not a series'
  // page) only on desktop: hidden on mobile (the article has its own
  // "Stäng")
  const articlePage =
    pathname.startsWith("/articles/") &&
    !pathname.startsWith("/articles/series/");
  // The current page's submenu, below the main menu's links (desktop and
  // the mobile menu): the issues on the home page and an issue's; on the
  // articles page and a series' the filters; on an article's only the list
  // it's in and back to the articles (with its own contents, footnotes,
  // colophon: ArticlesMenu, from the page, renders into the slot); on the
  // subscribe page the plans
  const submenu =
    pathname === "/" || pathname.startsWith("/shop/") ? (
      // The same menu on the shop and an issue's page (staying open, the
      // path to the issue opening)
      <ShopSubmenu />
    ) : articlePage ? (
      <ArticleNavSubmenu />
    ) : pathname === "/articles" || pathname.startsWith("/articles/") ? (
      // The same menu on the articles page and a series' (staying open as
      // you go deeper, the path to the page opening level by level)
      <ArticlesNavSubmenu />
    ) : pathname === "/subscribe" && plans.length > 0 ? (
      <SubscribeSubmenu plans={plans} onJump={() => setNavOpen(false)} />
    ) : undefined;

  // A page with its hero (which has the logo)
  const heroPage = HERO_PATHS[pathname];
  const onHero = !!heroPage && !!heroes?.[heroPage];
  // Below it only on the home page; on the others at the screen's top from
  // the start
  const dropped = onHero && heroPage === "shop";
  // Desktop: the logo stays at the screen's top, as "Korg", on the pages with
  // a grid of covers (the shop, the articles, a series'); on the others it
  // scrolls away with the page
  const logoFixed =
    pathname === "/" ||
    pathname === "/articles" ||
    pathname.startsWith("/articles/series/");

  if (pathname.startsWith("/studio")) return null;
  return (
    <>
      <motion.div
        ref={barRef}
        // Closed: a solid bar (bg-background).
        // Open: dark (bg-foreground), filling the screen on mobile; on
        // desktop just the bar (the menu slides in as its own panel). Its
        // text light over the hero, dark past it (navText).
        // The same on every page.
        // Desktop: at the top of the page (absolute), scrolling away with it;
        // over an issue page (html[data-pdp]) at the top of that, moving up
        // as it scrolls (--pdp-scroll, set by IssuePage)
        // z-90: above the issue page (z-85), so it stays visible over it;
        // below the cart (z-100), always
        // Desktop: clicks pass through the bar's empty space to the page
        // under it (the filter buttons at the top…); only its links and
        // buttons take them.
        className={`${articlePage ? "max-lg:hidden" : ""} fixed lg:absolute lg:in-data-pdp:fixed lg:in-data-pdp:-translate-y-(--pdp-scroll) lg:in-data-pdp:duration-0 top-0 left-0 right-0 lg:pl-10 lg:pr-5 z-90 flex flex-col transition-[color,background-color,opacity,translate] duration-500 lg:h-auto lg:pointer-events-none lg:[&_a]:pointer-events-auto lg:[&_button]:pointer-events-auto 
        ${navText(navOpen)} ${navOpen ? "h-dvh bg-foreground lg:bg-transparent" : "bg-transparent h-[63px]"} ${navOpen ? "" : "max-lg:pointer-events-none"}`}
      >
        {/* ── DESKTOP: one row along the top: the nav links top left
            (horizontal), the logo centred, "Korg[n]" top right ── */}
        <div className="hidden lg:block">
          <div
            // Fixed, on the page's background: 96px tall at the top of the
            // page, 48px once scrolled; its links, logo and buttons on its
            // bottom edge
            data-top-bar
            // On the page's background; transparent while an issue page is
            // open (data-pdp on <html>, set by IssuePage)
            className="relative px-0 pt-5 pb-2 bg-transparent in-data-pdp:bg-transparent"
          >
            {/* 12 columns, 12px apart, 40px in: the pages (cols 1–2, top
                left); the logo (centred); Korg (col 12) */}
            <div className="grid grid-cols-12 gap-x-3 items-baseline ">
              {/* The logo, in the middle, at the top of the page,
                  scrolling away with it: its capitals 20px down, level with
                  "Tidskriften" (up by the room above them in a text-2 line:
                  0.324em) */}
              {/* (Not on a page with its hero, which has it: PageHero;
                  fixed on the pages with a grid: logoFixed) */}
              {!onHero && (
                <div
                  className={`col-start-5 col-span-4 row-start-1 flex justify-center ${logoFixed ? "lg:fixed lg:left-[calc(50%+10px)]" : "lg:absolute lg:left-1/2"} lg:top-[calc(1.25rem-0.324*var(--text-2))] lg:-translate-x-1/2 lg:pointer-events-auto`}
                >
                  <Button
                    data-reveal-part="mark"
                    variant="Link"
                    size="xs"
                    className={`${NAV_BTN} justify-center`}
                    asChild
                  >
                    <Link href="/" aria-label="L´Amour — La Mort">
                      <Reveal on={intro} order={0} at={LOGO_AT}>
                        <NavLogo />
                      </Reveal>
                    </Link>
                  </Button>
                </div>
              )}

              {/* Top left: the pages, one under the other, the hand on their
                  right pointing back at them. Fixed to the screen (from
                  the top, 20px in), staying while the page scrolls;
                  then "Logga in", "Om LL", "Kassa" and the settings. The
                  whole of it scrolls (no taller than the screen) */}
              {/* The vertical menu, fixed top left, over the navbar's
                  columns 1–3 (from the screen's edge to the end of col 3:
                  40px + three columns and two gaps; its text 20px in and
                  down; at most the screen's height). Clicks pass
                  through its empty space (only its links and buttons take
                  them). No background of its own; an article's large title
                  goes over it (OverlayTitle: overMenu) */}
              <div
                className={`hidden lg:flex fixed top-0 left-0 w-[calc(40px+(var(--page-w)-192px)/4+24px)] flex-col pl-5 pt-5 max-h-dvh ${dropped ? HERO_DROP : ""}`}
              >
                {/* "Meny  −" at the top: its capitals 20px down, on the
                    logo's line (pulled up by the room above the capitals
                    in a text-2 line: 0.324em); its "−" / "+" at the far
                    right (20px in, as the hands), folding the menu away
                    and back */}
                <Heading
                  label={t("menu")}
                  open={!menuShut}
                  onToggle={() => setMenuShut((v) => !v)}
                  className="pointer-events-auto font-baskervilleNeoText text-2 -mt-[calc(0.324*var(--text-2))]"
                />
                <nav
                  // Hidden once closed (useMenuStagger)
                  ref={menuRef}
                  data-reveal-part="nav"
                  // 20px below "Meny"; as tall as its contents, at most to
                  // the screen's bottom
                  className="min-h-0 pt-5 flex flex-col overflow-hidden"
                >
                  {/* The main menu, always there */}
                  <div className="shrink-0">
                    <NavLinks
                      key="desktop-links"
                      pathname={pathname}
                      close={() => setNavOpen(false)}
                      linkVariant="LLButtonLeft"
                      // The row's full width, the hand (☜) at its far right
                      // (20px in): the same place on every link. Hovering
                      // another link moves the hand there (the current
                      // page's hides while another is hovered). As tall as
                      // their text
                      linkClassName={`${NAV_BTN} h-auto lg:h-auto items-center lg:items-center relative w-full pr-5 justify-between group-has-[a:hover]/nav:not-hover:aria-[current=page]:after:opacity-0`}
                      // The links' rows the nav's full width (cols 1–3, its
                      // padding included)
                      listClassName="group/nav flex flex-col gap-0 items-stretch list-none"
                      handOpen={!submenuShut}
                      onHand={
                        submenu ? () => setSubmenuShut((v) => !v) : undefined
                      }
                    />
                  </div>
                  {/* Below it the current page's submenu, scrolling on its
                      own once it reaches the screen's bottom; folding away
                      and back with the hand (kept, so its lists stay as
                      they were) */}
                  {submenu && (
                    <div className="min-h-0 overflow-y-auto scrollbar-none">
                      <motion.div
                        initial={false}
                        animate={
                          submenuShut
                            ? { height: 0, opacity: 0 }
                            : { height: "auto", opacity: 1 }
                        }
                        transition={{ duration: 0.3, ease: "easeInOut" }}
                        className="overflow-hidden"
                      >
                        {submenu}
                      </motion.div>
                    </div>
                  )}
                </nav>
              </div>

              {/* "Korg[n]" (opens the cart), top right, fixed (its capitals 20px down, level with the logo and "Tidskriften"; 20px in, as the grids),
                  staying while the page scrolls */}
              <div
                className={`col-start-12 row-start-1 flex justify-end lg:fixed lg:top-[calc(1.25rem-0.324*var(--text-2))] lg:right-5 lg:pointer-events-auto ${dropped ? HERO_DROP : ""}`}
              >
                <Button
                  variant="Link"
                  size="xs"
                  className={`${NAV_BTN} gap-0`}
                  // Opens the cart; while it's open (on top of it), closes it
                  onClick={() => setDrawerOpen(!drawerOpen)}
                  aria-expanded={drawerOpen}
                  aria-label={t("openCart")}
                >
                  {t("cartWord")}
                  {/* The count, raised; none while the cart is empty */}
                  {totalItems > 0 && (
                    <sup className="text-[10px] leading-none tracking-normal tabular-nums">
                      {totalItems}
                    </sup>
                  )}
                </Button>
              </div>
            </div>
          </div>
        </div>

        {/* ── HEADER (mobile): the menu button top left, the logo in
            the middle, "Cart" top right. On mobile's 21px lines: one line down
            (pt-[21px]), each item one line tall, the header three lines
            (63px) ── */}
        <div
          // Fixed at the top (in the fixed bar), not moving with the page.
          // Clicks: the bar around it lets them through, the header itself
          // takes them
          className={`relative flex lg:hidden justify-between items-start w-full shrink-0 h-auto  px-0 top-5 pointer-events-auto transition-colors duration-300 ${navOpen ? "bg-foreground" : dropped ? HERO_DROP : ""}`}
        >
          {/* No pointing hands (the link variant's ::after) */}
          <span
            // Open: dark, as the menu behind it (its text light: navText)
            className={`flex justify-between w-full items-center h-auto pt-0 lg:h-12 transition-colors duration-300 ${navOpen ? "bg-foreground" : "bg-transparent"}`}
          >
            {/* Top left: the menu button, three lines, a cross while the menu
                is open (18px: the lines start 2px into it) */}
            <button
              data-reveal-part="nav"
              type="button"
              onClick={() => setNavOpen((v) => !v)}
              aria-expanded={navOpen}
              aria-label={navOpen ? t("closeMenu") : t("menu")}
              className="flex size-[21px] shrink-0 cursor-pointer items-center justify-center transition-opacity hover:opacity-60 ml-[18px]"
            >
              {/* Three thin lines (a hamburger); a cross while open */}
              <svg
                aria-hidden
                viewBox="0 0 20 20"
                className="size-8"
                fill="none"
                stroke="currentColor"
                strokeWidth={1}
              >
                {navOpen ? (
                  <path d="M3 3 L17 17 M17 3 L3 17" />
                ) : (
                  <path d="M2 5 H18 M2 10 H18 M2 15 H18" />
                )}
              </svg>
            </button>
            {/* The logo, in the middle of the screen */}
            <Button
              data-reveal-part="mark"
              variant="link"
              size="xs"
              // text-2 (as the menu's links)
              // Home page: only while the menu is open (its first screen has
              // the logo: PageHero)
              className={`absolute left-1/2 -translate-x-1/2 flex items-center justify-center px-0 h-auto font-baskervilleNeoText text-2 normal-case tracking-normal w-auto after:content-none ${onHero && !navOpen ? "invisible" : ""}`}
              asChild
            >
              <Link href="/" aria-label="L´Amour — La Mort">
                {/* "L'Amour — La Mort" typed out on load; scrolled, typed
                    back to "L'—L" (the dash without its spaces) */}
                <span
                  aria-hidden
                  className="block whitespace-nowrap font-baskervilleNeoText"
                >
                  {lamourText}
                  {scrolled ? "—" : " — "}
                  {lamortText}
                </span>
              </Link>
            </Button>

            {/* Top right: "Cart" with the item count raised
              (superscript), in text-2 as the logo */}
            <div data-reveal-part="nav" className="flex items-center">
              <Button
                variant="link"
                size="xs"
                className="w-auto h-auto px-0 mr-5 font-baskervilleNeoText text-2 normal-case tracking-normal after:content-none"
                onClick={() => setDrawerOpen(true)}
                aria-label={t("openCart")}
              >
                <motion.span
                  key={totalItems}
                  className="inline-block"
                  initial={{ opacity: 0, y: 4 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.25, ease: "easeOut" }}
                >
                  {t("cartWord")}
                  {/* The count, raised; none while the cart is empty */}
                  {totalItems > 0 && (
                    <>
                      {" "}
                      <span className="inline-flex align-super text-[10px] leading-none tracking-normal">
                        {totalItems}
                      </span>
                    </>
                  )}
                </motion.span>
              </Button>
            </div>
          </span>
        </div>

        {/* ── NAV OVERLAY (mobile): the menu filling the screen (dark),
            the links in a column below "Meny", like the desktop menu ── */}
        <div
          // Below the header (which sits 24px down: top-6)
          className={`flex flex-col flex-1 min-h-0 mt-40  px-5 overflow-y-auto overscroll-contain lg:hidden ${navOpen ? "" : "hidden"}`}
        >
          <AnimatePresence>
            {navOpen && (
              <NavLinks
                key="mobile-links"
                pathname={pathname}
                close={() => setNavOpen(false)}
                // A column, text-2, its links 32px rows (its submenus as tall
                // as their text)
                listClassName="flex flex-col items-stretch list-none gap-y-0 w-full text-2"
                // Full width, the current page's pointing hand (☜) at its
                // right end; light, on the dark menu
                linkVariant="LLButtonLeft"
                linkClassName="h-8 w-full justify-between text-2 normal-case tracking-normal text-white"
              />
            )}
            {/* As the desktop menu: the current page's submenu below the
                three links */}
            {navOpen && submenu && <div key="mobile-submenu">{submenu}</div>}
          </AnimatePresence>
        </div>
      </motion.div>
    </>
  );
}
