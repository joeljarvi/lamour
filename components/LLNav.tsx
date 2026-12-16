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
import { SLOT_EVENT } from "./ArticlesSubmenu";
import {
  ArticleNavSubmenu,
  ArticlesNavSubmenu,
  BackHand,
  ShopSubmenu,
  SubscribeSubmenu,
  type NavPlan,
} from "./NavSubmenu";
import { GRID_ID, GRID_PATH } from "@/lib/gridPath";
import { PDP_CLOSE } from "@/lib/pdpEvents";
import { HERO_PATHS, type HeroPageKey } from "@/lib/heroDefaults";
import { useMenuStagger } from "@/lib/useMenuStagger";
import { ScrambleText } from "./ScrambleText";
import ExtendedNav from "./ExtendedNav";
import { shiftScroll } from "@/lib/smoothScroll";
import { LOAD_ITEM_STAGGER, useLoadProgress } from "@/lib/useLoadProgress";
import { useNavProgress } from "@/lib/useNavProgress";
import { useUserScroll } from "@/lib/useUserScroll";
import { FOOTNOTE_EVENT } from "@/lib/footnotes";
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
// Text, text-2, normal case;
// "+" opening each one's submenu; fading in one after another. A click closes the menu
// The desktop bar's buttons: text-2, normal case, no padding or fixed height
const NAV_BTN =
  "h-auto lg:h-auto flex items-baseline px-0 font-baskervilleNeoText text-2 normal-case tracking-normal whitespace-nowrap";

// The main menu, always at the top of the menu, the current page's submenu
// under its link; the CMS's pages, "Om LL" and the language below them
// (ExtendedNav)
const PAGES = [
  { key: "shop", href: "/" },
  { key: "articles", href: "/articles" },
  { key: "subscribe", href: "/subscribe" },
] as const;
type PageKey = (typeof PAGES)[number]["key"];

function NavLinks({
  pathname,
  close,
  submenus,
  open,
  onToggle,
  linkVariant = "link",
  linkClassName,
  listClassName = "flex flex-row items-start list-none pt-3 pb-3",
}: {
  // The list's layout (default: a column)
  listClassName?: string;
  pathname: string;
  close: () => void;
  // The links' Button variant ("Link": the desktop nav's, blue shadow)
  linkVariant?: "link" | "Link" | "LLButtonLeft";
  // Extra classes for each link (merged over the defaults)
  linkClassName?: string;
  // Each page's submenu, under its link (none: no "+"), the open one, and
  // opening or closing one (its "+" / "−")
  submenus: Partial<Record<PageKey, React.ReactNode>>;
  open: PageKey | null;
  onToggle: (key: PageKey) => void;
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
        const submenu = submenus[key];
        const shown = open === key;
        return (
          <motion.li
            key={key}
            variants={ITEM_VARIANTS}
            // The open one gives way when the menu is taller than the screen
            // (desktop): its submenu scrolls, the main links all in view
            className={cn("flex flex-col", shown ? "min-h-16" : "shrink-0")}
          >
            <div className="flex shrink-0 items-center justify-between">
              <Button
                variant={linkVariant}
                size="xs"
                className={cn(
                  "w-auto h-12 lg:h-12 flex items-center lg:items-baseline px-0 font-baskervilleNeoText text-2 uppercase tracking-wider whitespace-nowrap",
                  linkClassName,
                  // The main menu's three in bold; no pointing hand: the "+"
                  // in its place
                  "font-bold after:content-none",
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
              {/* "+" / "−" at the far right, opening and closing its submenu */}
              {submenu && (
                <button
                  type="button"
                  onClick={() => onToggle(key)}
                  aria-expanded={shown}
                  aria-label={label}
                  className="flex h-8 w-8 shrink-0 cursor-pointer items-center justify-end font-baskervilleNeoText text-2 hover:opacity-60 lg:h-auto"
                >
                  <span aria-hidden>{shown ? "−" : "+"}</span>
                </button>
              )}
            </div>
            {/* The current page's kept while folded away (so its lists stay
                as they were), the others' only there while open */}
            <AnimatePresence initial={false}>
              {submenu && (here || shown) && (
                <motion.div
                  key="submenu"
                  initial={{ height: 0, opacity: 0 }}
                  animate={
                    shown
                      ? { height: "auto", opacity: 1 }
                      : { height: 0, opacity: 0 }
                  }
                  exit={{ height: 0, opacity: 0 }}
                  transition={{ duration: 0.3, ease: "easeInOut" }}
                  inert={!shown}
                  // Scrolls on its own, its rows fading out at its edges (its
                  // padding: at rest none do)
                  className="pointer-events-auto min-h-0 overflow-y-auto overscroll-contain scrollbar-none mask-[linear-gradient(to_bottom,transparent,black_16px,black_calc(100%-16px),transparent)]"
                >
                  {submenu}
                </motion.div>
              )}
            </AnimatePresence>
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

// The home page's navbar in the middle of the screen on a full load (dropped,
// below): off, it starts at the top
const NAV_STARTS_LOW = false as boolean;

export default function LLNav({
  plans = [],
  heroes,
  pages = [],
}: {
  // The pages made in the CMS, in the menu above "Om LL" (ExtendedNav)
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
  // The main link whose submenu is open, one at a time (its "+" / "−"): the
  // current page's on arriving
  const pageHere = (path: string) =>
    PAGES.find(({ href }) => isActive(path, href))?.key ?? null;
  const [openMenu, setOpenMenu] = useState<PageKey | null>(() =>
    pageHere(pathname),
  );
  const toggleMenu = (key: PageKey) =>
    setOpenMenu((open) => (open === key ? null : key));
  // Desktop: the vertical menu folded away under "Meny": by its "−"
  const [menuShut, setMenuShut] = useState<false | "button" | "scroll">(false);
  const menuRef = useRef<HTMLElement>(null);
  if (navPath !== pathname) {
    setNavPath(pathname);
    setNavOpen(false);
    setOpenMenu(pageHere(pathname));
    if (menuShut === "scroll") setMenuShut(false);
  }
  // An article's page, desktop: the whole menu folded away under "Meny" as
  // the reader scrolls; back on moving to another page
  const articlePage =
    pathname.startsWith("/articles/") &&
    !pathname.startsWith("/articles/series/");
  useUserScroll(articlePage && !menuShut, () => setMenuShut("scroll"));
  // A footnote's number clicked in the text with the menu folded away:
  // opened first, then the note asked for again (its list, in the submenu,
  // is only there to hear it once open)
  const noteHidden = articlePage && (openMenu !== "articles" || menuShut);
  useEffect(() => {
    if (!noteHidden) return;
    const onNote = (e: Event) => {
      const { detail } = e as CustomEvent<string>;
      setMenuShut(false);
      setOpenMenu("articles");
      window.setTimeout(
        () => window.dispatchEvent(new CustomEvent(FOOTNOTE_EVENT, { detail })),
        500,
      );
    };
    window.addEventListener(FOOTNOTE_EVENT, onNote, { once: true });
    return () => window.removeEventListener(FOOTNOTE_EVENT, onNote);
  }, [noteHidden]);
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
  useMenuStagger(menuRef, menuShut !== false || !revealed, () =>
    window.dispatchEvent(new Event(SLOT_EVENT)),
  );

  // Not in the studio. On an article (/articles/<slug>; not a series'
  // page) only on desktop: hidden on mobile (the article has its own
  // "Stäng")
  // The main links' submenus (desktop and the mobile menu): the issues; the
  // series, the categories and all the articles, but on an article's page
  // only the list it's in and back to the articles (with its own contents,
  // footnotes, colophon: ArticlesMenu, from the page, renders into the slot);
  // the subscription plans
  const submenus = {
    shop: <ShopSubmenu />,
    articles: articlePage ? <ArticleNavSubmenu /> : <ArticlesNavSubmenu />,
    subscribe:
      plans.length > 0 ? (
        <SubscribeSubmenu plans={plans} onJump={() => setNavOpen(false)} />
      ) : undefined,
  };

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
  const dropped = NAV_STARTS_LOW && !lifted && pathname === "/";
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

  if (pathname.startsWith("/studio")) return null;
  return (
    <>
      <motion.div
        ref={barRef}
        // Closed: see-through, the page scrolling by under it.
        // Open: the site's primary colour, filling the screen on mobile; on
        // desktop just the bar (the menu slides in as its own panel). Its
        // text light over the hero, dark past it (navText).
        // The same on every page.
        // Fixed to the screen, all of it (the menu, the logo, "Korg"), over an
        // issue page too
        // z-90: above the issue page (z-85), so it stays visible over it;
        // below the cart (z-100), always
        // Desktop: clicks pass through the bar's empty space to the page
        // under it (the filter buttons at the top…); only its links and
        // buttons take them.
        // A link in it closes the cart
        onClick={(e) => {
          if ((e.target as Element).closest("a")) setDrawerOpen(false);
        }}
        className={`${articlePage ? "max-lg:hidden" : ""} fixed top-0 left-0 right-0 z-90 flex flex-col transition-[color,background-color,opacity,translate] duration-500 lg:h-auto lg:pointer-events-none lg:[&_a]:pointer-events-auto lg:[&_button]:pointer-events-auto 
        ${navText(navOpen)} ${navOpen ? "h-dvh bg-primary lg:bg-transparent" : "bg-transparent h-[63px]"} ${navOpen ? "" : "max-lg:pointer-events-none"}`}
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
            className="relative px-0 pt-6 pb-2 bg-transparent in-data-pdp:bg-transparent"
          >
            {/* On the page's 24 columns (globals.css: --cols-6), each six wide:
                the menu (cols 1–6), the logo (10–15), "Korg" (19–24) */}
            <div className="contents">
              {/* The logo, staying at the top of the screen, as the menu:
                  as the filters (Button variant="filter"), over
                  columns 10–15, 40px tall, 24px down, level with "Meny" */}
              {/* (Not on a page with its hero, which has it: PageHero) */}
              {!onHero && (
                <div
                  className={`lg:absolute lg:top-6 lg:left-[calc((var(--page-w)-var(--cols-6))/2)] lg:w-(--cols-6) lg:pointer-events-auto ${dropped ? HERO_DROP : ""}`}
                >
                  <Button
                    data-reveal-part={loading ? undefined : "mark"}
                    variant="filter"
                    className="justify-center"
                    asChild
                  >
                    <Link href="/" aria-label="L´Amour — La Mort">
                      <NavLogo loading={loading} />
                    </Link>
                  </Button>
                </div>
              )}

              {/* Top left: the pages, one under the other, each with its
                  "+" on the right. Fixed to the screen (from
                  the top, 24px in), staying while the page scrolls;
                  then "Logga in", "Om LL", "Kassa" and the settings. The
                  whole of it scrolls (no taller than the screen) */}
              {/* The vertical menu, fixed top left, over
                  columns 1–6 (--cols-6, and 24px on both sides; its text 24px
                  in and down; at most the screen's height). Clicks pass
                  through its empty space (only its links and buttons take
                  them). No background of its own; an article's large title
                  goes over it (OverlayTitle: overMenu) */}
              <div
                className={`hidden lg:flex fixed top-0 left-0 w-[calc(var(--cols-6)+3rem)] flex-col pt-6 h-dvh ${dropped ? HERO_DROP : ""}`}
              >
                {/* "Meny  −" at the top, columns 1–6: as the logo and
                    "Korg" (Button variant="filter"), 24px down, 40px tall;
                    folding the menu away and back */}
                {/* (Loading: "Laddar", without its "−"; then
                    scrambling into "Meny") */}
                <div
                  data-reveal-part={loading ? undefined : "mark"}
                  className="shrink-0"
                >
                  <Button
                    type="button"
                    variant="filter"
                    onClick={() => setMenuShut((v) => (v ? false : "button"))}
                    aria-expanded={!menuShut}
                    aria-label={t("menu")}
                    className="pointer-events-auto"
                  >
                    <ScrambleText
                      text={loading ? t("menuLoading") : t("menu")}
                      appear={loadHere}
                    />
                    <span aria-hidden className={revealed ? "" : "invisible"}>
                      {menuShut ? "+" : "−"}
                    </span>
                  </Button>
                </div>
                <nav
                  // Hidden once closed (useMenuStagger)
                  ref={menuRef}
                  // Loading: hidden from the start (useMenuStagger shows it)
                  hidden={loadHere}
                  data-reveal-part="nav"
                  // 24px in on every side (in line with "Meny" and its "−"); as
                  // tall as its contents, at most to the screen's bottom
                  className="min-h-0 p-6 flex flex-col overflow-hidden"
                >
                  {/* The main menu, each link's submenu under it, opening and
                      closing with its "+"; scrolling on its own once it
                      reaches the screen's bottom */}
                  <div className="flex min-h-0 flex-col overflow-y-auto scrollbar-none">
                    <NavLinks
                      key="desktop-links"
                      pathname={pathname}
                      close={() => setNavOpen(false)}
                      linkVariant="LLButtonLeft"
                      // The row's full width but for its "+"; as tall as
                      // their text
                      linkClassName={`${NAV_BTN} h-auto lg:h-auto items-center lg:items-center min-w-0 flex-1 justify-start`}
                      // The links' rows the nav's full width (cols 1–6, its
                      // padding included)
                      listClassName="flex min-h-0 flex-col gap-0 items-stretch list-none"
                      submenus={submenus}
                      open={openMenu}
                      onToggle={toggleMenu}
                    />
                  </div>
                  {/* The extended nav ("Om LL", the other language), right below the
                      menu and its submenu, folding away with them; always in
                      view (the menu above scrolls), on every page */}
                  <div className="shrink-0 pt-6 font-baskervilleNeoText text-2 text-foreground">
                    <ExtendedNav pages={pages} />
                  </div>
                </nav>
                {/* On an issue's page: "☜ Tillbaka" below the whole menu, in
                    line with its submenu, there also with the menu folded
                    away, closing the page (back to the grid); on an
                    article's or a series' page "☜ Tillbaka till artiklar" */}
                {(pathname.startsWith("/shop/") ||
                  pathname.startsWith("/articles/")) && (
                  <Button
                    asChild={!pathname.startsWith("/shop/")}
                    data-reveal-part="nav"
                    variant="Link"
                    size="xs"
                    className={`${NAV_BTN} shrink-0 self-start ml-9 mb-6 gap-x-3 ${menuShut ? "mt-6" : ""}`}
                    onClick={
                      pathname.startsWith("/shop/")
                        ? () => window.dispatchEvent(new Event(PDP_CLOSE))
                        : undefined
                    }
                  >
                    {pathname.startsWith("/shop/") ? (
                      <>
                        <BackHand />
                        {t("back")}
                      </>
                    ) : (
                      <Link href="/articles">
                        <BackHand />
                        {t("backToArticles")}
                      </Link>
                    )}
                  </Button>
                )}
              </div>

              {/* "Korg[n]" (opens the cart), as the logo, over
                  columns 19–24 (its text; the button 24px wider on both
                  sides), staying there too */}
              <div
                data-reveal-part={loading ? undefined : "mark"}
                className={`lg:absolute lg:top-6 lg:right-0 lg:w-[calc(var(--cols-6)+3rem)] lg:pointer-events-auto ${dropped ? HERO_DROP : ""}`}
              >
                <Button
                  variant="filter"
                  // "Korg" on the left, on the right the count (0 when
                  // empty), while loading only the percentage
                  // In bold while the cart is open
                  className={cn(
                    "w-full justify-between",
                    drawerOpen && "font-bold",
                  )}
                  // Opens the cart; while it's open (on top of it), closes it
                  onClick={() => setDrawerOpen(!drawerOpen)}
                  aria-expanded={drawerOpen}
                  aria-label={t("openCart")}
                >
                  {/* Hidden while loading, then fading in with the count */}
                  <span
                    className={
                      loading
                        ? "opacity-0"
                        : "opacity-100 transition-opacity delay-300 duration-300"
                    }
                  >
                    {t("cartWord")}
                  </span>
                  <LoadSwap
                    loading={loading ? `${percent}%` : null}
                    // Its turn only on a full load
                    order={pageLoad.loading ? 2 : 0}
                  >
                    <span className="tabular-nums">{totalItems}</span>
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
          className={`relative flex lg:hidden justify-between items-start w-full shrink-0 h-auto  px-0 top-6 pointer-events-auto transition-colors duration-300 ${navOpen ? "bg-primary" : dropped ? HERO_DROP : ""}`}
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
              onClick={() => {
                setDrawerOpen(false);
                setNavOpen((v) => !v);
              }}
              aria-expanded={navOpen}
              aria-label={navOpen ? t("closeMenu") : t("menu")}
              className={`flex shrink-0 cursor-pointer items-center transition-opacity hover:opacity-60 ${loading ? "ml-6 h-[21px] font-baskervilleNeoText text-2" : "size-[21px] justify-center ml-[22px]"}`}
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
                className={cn(
                  "w-auto h-auto px-0 mr-6 font-baskervilleNeoText text-2 normal-case tracking-normal after:content-none",
                  // In bold while the cart is open
                  drawerOpen && "font-bold",
                )}
                // Opens the cart (over the page: the menu closed), or closes it
                onClick={() => {
                  setNavOpen(false);
                  setDrawerOpen(navOpen || !drawerOpen);
                }}
                aria-expanded={drawerOpen}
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
                    {/* The count; none while the cart is empty */}
                    {totalItems > 0 && (
                      <>
                        {" "}
                        <span className="tabular-nums">{totalItems}</span>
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
          className={`flex flex-col flex-1 min-h-0 mt-40  px-6 overflow-y-auto overscroll-contain lg:hidden ${navOpen ? "" : "hidden"}`}
        >
          <AnimatePresence>
            {navOpen && (
              <NavLinks
                key="mobile-links"
                submenus={submenus}
                open={openMenu}
                onToggle={toggleMenu}
                pathname={pathname}
                close={() => setNavOpen(false)}
                // A column, text-2, its links 32px rows (its submenus as tall
                // as their text)
                listClassName="flex flex-col items-stretch list-none gap-y-0 w-full text-2"
                // Full width but for its "+"; light, on the menu's colour
                linkVariant="LLButtonLeft"
                linkClassName="h-8 min-w-0 flex-1 justify-start text-2 normal-case tracking-normal text-white"
              />
            )}
          </AnimatePresence>
          {/* The extended nav ("Om LL", the other language) below them */}
          <div
            className="flex flex-1 shrink-0 flex-col items-start py-6 font-baskervilleNeoText text-2 text-background"
            onClick={(e) => {
              if ((e.target as Element).closest("a")) setNavOpen(false);
            }}
          >
            <ExtendedNav pages={pages} />
          </div>
        </div>
      </motion.div>
    </>
  );
}
