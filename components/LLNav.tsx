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
  LanguageSettings,
  ShopSubmenu,
  SubscribeSubmenu,
  type NavPlan,
} from "./NavSubmenu";
import { GRID_ID, GRID_PATH } from "@/lib/gridPath";
import { PDP_CLOSE } from "@/lib/pdpEvents";
import { HERO_PATHS, type HeroPageKey } from "@/lib/heroDefaults";
import { useMenuStagger } from "@/lib/useMenuStagger";
import { ScrambleText } from "./ScrambleText";
import { isMainPage } from "@/lib/mainPages";
import ExtendedNav from "./ExtendedNav";
import { shiftScroll } from "@/lib/smoothScroll";
import { LOAD_ITEM_STAGGER, useLoadProgress } from "@/lib/useLoadProgress";
import { useNavProgress } from "@/lib/useNavProgress";
import type { NavPage } from "@/lib/sanity/pages";

const LOGO = "L'Amour — La Mort";

// "Korg"'s text while the page loads (`loading`: appearing at its
// turn, `order`, left to right), then its own (`children`), fading in in
// its place
function LoadSwap({
  loading,
  order,
  children,
}: {
  loading: React.ReactNode | null;
  order: number;
  children: React.ReactNode;
}) {
  return (
    // The loading texts fade in at their turn from the first paint; the
    // navbar's own (not loading) there at once
    <AnimatePresence mode="wait" initial={loading != null}>
      {loading != null ? (
        <motion.span
          key="loading"
          className="inline-block whitespace-nowrap tabular-nums"
          initial={{ opacity: 0 }}
          animate={{
            opacity: 1,
            transition: {
              duration: 0.5,
              delay: (order * LOAD_ITEM_STAGGER) / 1000,
            },
          }}
          exit={{ opacity: 0, transition: { duration: 0.3 } }}
        >
          {loading}
        </motion.span>
      ) : (
        <motion.span
          key="nav"
          className="inline-flex items-baseline whitespace-nowrap"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ duration: 0.3 }}
        >
          {children}
        </motion.span>
      )}
    </AnimatePresence>
  );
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
// full-screen menu is in the site's primary colour)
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

// The navbar's name, as text: "L'Amour — La Mort" in Baskerville Neo Text
// (the button around it sets its size and case). Scrambles in as the page
// starts loading
function NavLogo({ loading }: { loading: boolean }) {
  return (
    <span className="block whitespace-nowrap font-baskervilleNeoText">
      <ScrambleText
        text={LOGO}
        again={loading}
        appear={loading}
        delay={LOAD_ITEM_STAGGER}
      />
    </span>
  );
}

/* ─── NAV LINKS ─── */

// The nav links in a column (the menu's contents, on desktop below "Meny"
// in the bar, on mobile on the dark full-screen menu): Baskerville Neo
// Text, text-2, normal case; the pointing hand (☜) on hover and for the
// current page; fading in one after another. A click closes the menu
// The desktop bar's buttons: text-2, normal case, no padding or fixed height
const NAV_BTN =
  "h-auto lg:h-auto flex items-baseline px-0 font-baskervilleNeoText text-2 normal-case tracking-normal whitespace-nowrap";

// The main menu, always at the top of the menu; the current page's submenu
// opens below all three, and "Om LL" and "Kassa" below that (ExtendedNav)
const PAGES = [
  { key: "shop", href: "/" },
  { key: "articles", href: "/articles" },
  { key: "subscribe", href: "/subscribe" },
] as const;

function NavLinks({
  pages,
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
  // The pages made in the CMS, below the main ones
  pages: NavPage[];
  pathname: string;
  close: () => void;
  // The links' Button variant ("Link": the desktop nav's, blue shadow)
  linkVariant?: "link" | "Link" | "LLButtonLeft";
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
      {[
        ...PAGES.map(({ key, href }) => ({ key, href, label: t(key) })),
        ...pages.map(({ href, title }) => ({ key: href, href, label: title })),
      ].map(({ key, href, label }) => {
        const here = isActive(pathname, href);
        // The current page's hand as a button (its submenu folding)
        const hand = here && onHand && linkVariant === "LLButtonLeft";
        return (
          <motion.li
            key={key}
            variants={ITEM_VARIANTS}
            className={hand ? "relative" : undefined}
          >
            <Button
              variant={linkVariant}
              size="xs"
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
// The home page, on a full load: the navbar's row in the middle of the
// screen (--nav-drop: globals.css), the shop grid below it; scrolling, it
// moves up with the page (--nav-scroll) until it's at the top, then stays
// there, for good (the room above the grid taken away: lifted)
const HERO_DROP =
  "translate-y-[max(0px,calc(var(--nav-drop)-var(--nav-scroll,0px)))]";

export default function LLNav({
  plans = [],
  heroes,
  pages = [],
}: {
  // The pages made in the CMS, in the menu below "Prenumerera"
  pages?: NavPage[];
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

  // The page's scroll (motion's useScroll)
  const { scrollY } = useScroll();
  const onScroll = (y: number) => {
    // For the home page's bar (HERO_DROP), only while it needs it: a change
    // on <html> has the browser restyle the whole page, every frame
    const root = document.documentElement;
    if (!root.hasAttribute("data-nav-drop") && !heroes?.shop) return;
    root.style.setProperty("--nav-scroll", `${Math.max(0, y)}px`);
  };
  useMotionValueEvent(scrollY, "change", onScroll);
  // Once on load (a page opened already scrolled)
  useEffect(() => {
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

  // Loading (a full load of the home page): the menu's, the logo's and
  // "Korg"'s places show "Laddar", the name (scrambling in) and the
  // page loading, 0–100%, appearing one after another, the page's content
  // hidden meanwhile (globals.css: html[data-loading]); then their own
  // texts, alone for a while before the page shows (revealed). The nav
  // stays mounted while navigating, so it plays once
  const [loadHere] = useState(() => pathname === "/");
  const pageLoad = useLoadProgress(loadHere);
  const { revealed } = pageLoad;
  // Going between the main pages: the same texts again, the page staying
  const navLoad = useNavProgress(pathname, pages);
  const loading = pageLoad.loading || navLoad.loading;
  const percent = pageLoad.loading ? pageLoad.percent : navLoad.percent;
  // The menu's rows one after another (after loading too, once the words
  // have scrambled in); opening, the page's own submenu finds its
  // place in it again
  useMenuStagger(menuRef, menuShut || !revealed, () =>
    window.dispatchEvent(new Event(SLOT_EVENT)),
  );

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
  // In the middle of the screen while the page loads (useLoadProgress) and
  // after, the shop grid below it (html[data-nav-drop]: ShopClient), until
  // scrolled up to the top with the page; then, in the same moment, the
  // room above the grid goes and the page's scroll with it (nothing
  // moves), so it can't be scrolled back down to: once only
  const [lifted, setLifted] = useState(!loadHere);
  // (Leaving the home page lifts it too: only once, and only there)
  const dropped = !lifted && pathname === "/";
  useEffect(() => {
    const root = document.documentElement;
    if (!dropped) {
      root.removeAttribute("data-nav-drop");
      return;
    }
    root.setAttribute("data-nav-drop", "");
    // --nav-drop in pixels
    const dropPx = () => {
      const probe = document.createElement("div");
      probe.style.cssText =
        "position:absolute;visibility:hidden;height:var(--nav-drop)";
      document.body.appendChild(probe);
      const h = probe.getBoundingClientRect().height;
      probe.remove();
      return h;
    };
    const onScroll = () => {
      const drop = dropPx();
      if (window.scrollY < drop) return;
      // Once only (a glide may go on past it before this effect is undone)
      window.removeEventListener("scroll", onScroll);
      root.removeAttribute("data-nav-drop");
      shiftScroll(-drop);
      setLifted(true);
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, [dropped]);
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    if (pathname !== "/") setLifted(true);
  }, [pathname]);
  // Desktop: the logo stays at the screen's top, as "Korg", on the pages with
  // a grid of covers (the shop, the articles, a series'); on the others it
  // scrolls away with the page
  const logoFixed =
    pathname === "/" ||
    pathname === "/articles" ||
    pathname.startsWith("/articles/series/");

  // Mobile: the bar on the page's background (60px), the page scrolling
  // under it: on every page but the home page and those with a hero, which
  // have their own (ShopBarBackground)
  const solidBar = pathname !== "/" && !onHero;

  if (pathname.startsWith("/studio")) return null;
  return (
    <>
      <motion.div
        ref={barRef}
        // Closed: on mobile on the page's background (solidBar).
        // Open: the site's primary colour, filling the screen on mobile; on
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
        ${navText(navOpen)} ${navOpen ? "h-dvh bg-primary lg:bg-transparent" : solidBar ? "h-15 bg-background lg:bg-transparent" : "bg-transparent h-[63px]"} ${navOpen ? "" : "max-lg:pointer-events-none"}`}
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
                  className={`col-start-5 col-span-4 row-start-1 flex justify-center ${logoFixed ? "lg:fixed lg:left-[calc(50%+10px)]" : "lg:absolute lg:left-1/2"} lg:top-[calc(1.25rem-0.324*var(--text-2))] lg:-translate-x-1/2 lg:pointer-events-auto ${dropped ? HERO_DROP : ""}`}
                >
                  <Button
                    data-reveal-part={loading ? undefined : "mark"}
                    variant="Link"
                    size="xs"
                    className={`${NAV_BTN} justify-center`}
                    asChild
                  >
                    <Link href="/" aria-label="L´Amour — La Mort">
                      <NavLogo loading={loading} />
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
                className={`hidden lg:flex fixed top-0 left-0 w-[calc(40px+(var(--page-w)-192px)/4+24px)] flex-col pl-5 pt-5 h-dvh ${dropped ? HERO_DROP : ""}`}
              >
                {/* "Meny  −" at the top: its capitals 20px down, on the
                    logo's line (pulled up by the room above the capitals
                    in a text-2 line: 0.324em); its "−" / "+" at the far
                    right (20px in, as the hands), folding the menu away
                    and back */}
                {/* (Loading: "Laddar", without its "−"; then
                    scrambling into "Meny") */}
                <div data-reveal-part={loading ? undefined : "mark"}>
                  <Heading
                    label={
                      <ScrambleText
                        text={loading ? t("menuLoading") : t("menu")}
                        appear={loadHere}
                      />
                    }
                    ariaLabel={t("menu")}
                    open={!menuShut}
                    onToggle={() => setMenuShut((v) => !v)}
                    className={`pointer-events-auto font-baskervilleNeoText text-2 -mt-[calc(0.324*var(--text-2))] ${revealed ? "" : "[&>button:last-child]:invisible"}`}
                  />
                </div>
                <nav
                  // Hidden once closed (useMenuStagger)
                  ref={menuRef}
                  // Loading: hidden from the start (useMenuStagger shows it)
                  hidden={loadHere}
                  data-reveal-part="nav"
                  // 20px below "Meny"; as tall as its contents, at most to
                  // the screen's bottom
                  className="min-h-0 pt-5 flex flex-col overflow-hidden"
                >
                  {/* The main menu, always there */}
                  <div className="shrink-0">
                    <NavLinks
                      key="desktop-links"
                      pages={pages}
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
                  {/* The extended nav ("Om LL", "Kassa"), right below the
                      menu and its submenu, folding away with them; always in
                      view (the submenu scrolls). Only on the main pages, not
                      on those with a slug (an article's, an issue's, a CMS
                      page's…) */}
                  {isMainPage(pathname) && (
                    <div className="shrink-0 pt-5 font-baskervilleNeoText text-2 text-foreground">
                      <ExtendedNav />
                    </div>
                  )}
                </nav>
                {/* On an issue's page: "☜ Tillbaka" below the menu, in line
                    with its submenu (also with the menu folded away),
                    closing the page (back to the grid). The submenu has its
                    own 20px below it */}
                {pathname.startsWith("/shop/") && (
                  <Button
                    data-reveal-part="nav"
                    variant="Link"
                    size="xs"
                    className={`${NAV_BTN} shrink-0 self-start ml-5 mb-5 gap-x-5 ${menuShut || submenuShut ? "mt-5" : ""}`}
                    onClick={() => window.dispatchEvent(new Event(PDP_CLOSE))}
                  >
                    <span
                      aria-hidden
                      className="font-baskervilleNeoDisplay leading-none"
                    >
                      ☜
                    </span>
                    {t("back")}
                  </Button>
                )}
                {/* The site's language, fixed at the screen's bottom, the
                    menu above it scrolling when there isn't room for both.
                    Only on the main pages, as the extended nav */}
                {isMainPage(pathname) && (
                  <div
                    data-reveal-part="nav"
                    className="mt-auto shrink-0 pt-5 pb-5 text-foreground"
                  >
                    <LanguageSettings />
                  </div>
                )}
              </div>

              {/* "Korg[n]" (opens the cart), top right, fixed (its capitals 20px down, level with the logo and "Tidskriften"; 40px in, its right edge on the grids' (the shop's and the articles')),
                  staying while the page scrolls */}
              <div
                data-reveal-part={loading ? undefined : "mark"}
                className={`col-start-12 row-start-1 flex justify-end lg:fixed lg:top-[calc(1.25rem-0.324*var(--text-2))] lg:right-10 lg:pointer-events-auto ${dropped ? HERO_DROP : ""}`}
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
                  <LoadSwap
                    loading={loading ? `${percent}%` : null}
                    // Its turn only on a full load
                    order={pageLoad.loading ? 2 : 0}
                  >
                    {t("cartWord")}
                    {/* The count, raised; none while the cart is empty */}
                    {totalItems > 0 && (
                      <sup className="text-1 leading-none tracking-normal tabular-nums">
                        {totalItems}
                      </sup>
                    )}
                  </LoadSwap>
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
          className={`relative flex lg:hidden justify-between items-start w-full shrink-0 h-auto  px-0 top-5 pointer-events-auto transition-colors duration-300 ${navOpen ? "bg-primary" : dropped ? HERO_DROP : ""}`}
        >
          {/* No pointing hands (the link variant's ::after) */}
          <span
            // Open: in the primary colour, as the menu behind it (its text light: navText)
            className={`flex justify-between w-full items-center h-auto pt-0 lg:h-12 transition-colors duration-300 ${navOpen ? "bg-primary" : "bg-transparent"}`}
          >
            {/* Top left: the menu button, three lines, a cross while the menu
                is open (18px: the lines start 2px into it) */}
            <button
              data-reveal-part={loading ? undefined : "mark"}
              type="button"
              onClick={() => setNavOpen((v) => !v)}
              aria-expanded={navOpen}
              aria-label={navOpen ? t("closeMenu") : t("menu")}
              className={`flex shrink-0 cursor-pointer items-center transition-opacity hover:opacity-60 ${loading ? "ml-5 h-[21px] font-baskervilleNeoText text-2" : "size-[21px] justify-center ml-[18px]"}`}
            >
              {/* Loading: "Laddar" in its place */}
              {loading ? (
                <ScrambleText text={t("menuLoading")} appear />
              ) : (
                // Three thin lines (a hamburger); a cross while open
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
              )}
            </button>
            {/* The logo, in the middle of the screen */}
            <Button
              data-reveal-part={loading ? undefined : "mark"}
              variant="link"
              size="xs"
              // text-2 (as the menu's links)
              // Home page: only while the menu is open (its first screen has
              // the logo: PageHero)
              className={`absolute left-1/2 -translate-x-1/2 flex items-center justify-center px-0 h-auto font-baskervilleNeoText text-2 normal-case tracking-normal w-auto after:content-none ${onHero && !navOpen ? "invisible" : ""}`}
              asChild
            >
              <Link href="/" aria-label="L´Amour — La Mort">
                <NavLogo loading={loading} />
              </Link>
            </Button>

            {/* Top right: "Cart" with the item count raised
              (superscript), in text-2 as the logo */}
            <div
              data-reveal-part={loading ? undefined : "mark"}
              className="flex items-center"
            >
              <Button
                variant="link"
                size="xs"
                className="w-auto h-auto px-0 mr-5 font-baskervilleNeoText text-2 normal-case tracking-normal after:content-none"
                onClick={() => setDrawerOpen(true)}
                aria-label={t("openCart")}
              >
                <LoadSwap
                  loading={loading ? `${percent}%` : null}
                  // Its turn only on a full load
                  order={pageLoad.loading ? 2 : 0}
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
                        <span className="inline-flex align-super text-1 leading-none tracking-normal">
                          {totalItems}
                        </span>
                      </>
                    )}
                  </motion.span>
                </LoadSwap>
              </Button>
            </div>
          </span>
        </div>

        {/* ── NAV OVERLAY (mobile): the menu filling the screen (bg-primary),
            the links in a column below "Meny", like the desktop menu ── */}
        <div
          // Below the header (which sits 24px down: top-6)
          className={`flex flex-col flex-1 min-h-0 mt-40  px-5 overflow-y-auto overscroll-contain lg:hidden ${navOpen ? "" : "hidden"}`}
        >
          <AnimatePresence>
            {navOpen && (
              <NavLinks
                key="mobile-links"
                pages={pages}
                pathname={pathname}
                close={() => setNavOpen(false)}
                // A column, text-2, its links 32px rows (its submenus as tall
                // as their text)
                listClassName="flex flex-col items-stretch list-none gap-y-0 w-full text-2"
                // Full width, the current page's pointing hand (☜) at its
                // right end; light, on the menu's colour
                linkVariant="LLButtonLeft"
                linkClassName="h-8 w-full justify-between text-2 normal-case tracking-normal text-white"
              />
            )}
            {/* As the desktop menu: the current page's submenu below the
                three links */}
            {navOpen && submenu && <div key="mobile-submenu">{submenu}</div>}
          </AnimatePresence>
          {/* The extended nav ("Om LL", "Kassa") below them; the site's
              language at the menu's bottom */}
          <div
            className="flex flex-1 shrink-0 flex-col items-start pt-5 pb-5 font-baskervilleNeoText text-2 text-background"
            onClick={(e) => {
              if ((e.target as Element).closest("a")) setNavOpen(false);
            }}
          >
            <ExtendedNav />
            <div className="mt-auto pt-10">
              <LanguageSettings />
            </div>
          </div>
        </div>
      </motion.div>
    </>
  );
}
