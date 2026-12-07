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
import DrunkToggle from "./DrunkToggle";
import { PDP_CLOSE } from "@/lib/pdpEvents";
import { useShopFilter } from "@/lib/shopFilter";
import { useArticleSearch } from "@/lib/articleSearch";
import {
  ArticlesNavSubmenu,
  LanguageSettings,
  ShopSubmenu,
} from "./NavSubmenu";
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

// The logo in the bar, as tall as the text it replaced. Its letters are a
// mask over a box in the text colour (bg-current), so it takes the
// navbar's colour like text does (light over the hero, dark elsewhere).
// The files' viewBoxes are cropped to the letters. Two to choose from:
// "Lamour kursiv" (italic, used always) and "Lamour svart" (upright
// capitals, not used now)
const LOGOS = {
  kursiv: {
    src: "/logo/lamour-kursiv-letters.svg",
    // As tall as text-2 (0.9rem, 14.4px), 4px up from the bottom (mb-1)
    className: "h-[0.9rem] mb-1 aspect-[108.5/13.5]",
  },
  svart: {
    src: "/logo/lamour-svart-letters.svg",
    // Capitals only: 12px, about text-sm's capitals
    className: "h-3 aspect-[212/15.5]",
  },
} as const;

// The navbar's name, as text (the logo files, LOGOS, unused)
function NavLogo() {
  // "L'Amour — La Mort" as text in Baskerville Neo Text (the button around
  // it sets its size and case)
  return (
    <span className="block whitespace-nowrap font-baskervilleNeoText">
      L&apos;Amour — La Mort
    </span>
  );
}

// The navbar's title, word by word, first of all (LOGO_AT), with the
// spaces between the words
function RevealWords({ on, text }: { on: boolean; text: string }) {
  return text.split(" ").map((word, i, words) => (
    <Reveal key={i} on={on} order={i} at={LOGO_AT}>
      {i < words.length - 1 ? `${word} ` : word}
    </Reveal>
  ));
}

/* ─── NAV LINKS ─── */

// The nav links in a column (the menu's contents, on desktop below "Meny"
// in the bar, on mobile on the dark full-screen menu): Baskerville Neo
// Text, text-sm, normal case; the pointing hand (☜) on hover and for the
// current page; fading in one after another. A click closes the menu
// The menu's pages, in order; on desktop numbered "1. Affären",
// "2. Artiklar"… (their submenus' sections continue it: "2.14 …")
// The desktop bar's buttons: text-1, normal case, no padding or fixed height
const NAV_BTN =
  "h-auto lg:h-auto flex items-baseline px-0 font-baskervilleNeoText text-1 normal-case tracking-normal whitespace-nowrap";

const PAGES = [
  { key: "shop", href: "/" },
  { key: "articles", href: "/articles" },
  { key: "subscribe", href: "/subscribe" },
  // The second part (the vertical menu's, below the pages): "Logga in"
  // (no page yet: shown as text until there is one), "Om LL", "Kassa"
  // (the checkout)
  { key: "login", href: null },
  { key: "about", href: "/about" },
  { key: "toCheckout", href: "/checkout" },
] as const;

// The vertical menu's two parts, by what each leaves out: the pages
// (Tidskriften, Artiklar, Prenumerera), and the rest ("" is "Logga in")
const PAGES_ONLY = ["", "/about", "/checkout"];
// The rest, the fixed footer's: "Logga in", "Om LL", "Kassa"
const REST_ONLY = ["/", "/articles", "/subscribe"];

// The pages with the fixed footer (desktop, fixed bottom left)
const BOTTOM_MENU_PAGES = ["/", "/articles", "/about", "/subscribe"];

// A page's number in the menu (1-based), or 1 for a page not in it
const pageNumber = (pathname: string) =>
  PAGES.findIndex((p) => p.href === pathname) + 1 || 1;

function NavLinks({
  pathname,
  close,
  submenu,
  handOpen = true,
  onHand,
  footer,
  onCart,
  linkVariant = "link",
  linkClassName,
  layout = false,
  exclude = [],
  numbered = false,
  listClassName = "flex flex-row items-start list-none pt-3 pb-3",
}: {
  // The list's layout (default: a column)
  listClassName?: string;
  pathname: string;
  close: () => void;
  // Given: a "Korg[n]" link after the pages, opening the cart (desktop)
  onCart?: () => void;
  // The links' Button variant ("Link": the desktop nav's, blue shadow)
  linkVariant?: "link" | "Link" | "LLButton" | "LLButtonLeft";
  // Extra classes for each link (merged over the defaults)
  linkClassName?: string;
  // Animate the links into place when the list's layout changes (motion)
  layout?: boolean;
  // Pages left out (their hrefs): the desktop bar has "Om LL" and "Kassa"
  // on the right, next to Korg
  exclude?: string[];
  // Below the last link, after an empty row (the desktop menu's
  // "Stäng meny")
  footer?: React.ReactNode;
  // Each link with its number ("1. Affären": the desktop menu)
  numbered?: boolean;
  // The desktop menu's section submenu, shown right below the current
  // page's link (Affären on the home page, Artiklar on the articles page)
  submenu?: React.ReactNode;
  // Given (desktop): the current page's pointing hand (☜) a button,
  // folding its submenu away and back (handOpen: shown)
  handOpen?: boolean;
  onHand?: () => void;
}) {
  const t = useTranslations("Nav");
  const { totalItems } = useCart();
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
      {PAGES.filter(({ href }) => !exclude.includes(href ?? ""))
        .map(({ key, href }, i) => ({
          key,
          label: numbered ? `${i + 1}. ${t(key)}` : t(key),
          href,
        }))
        .map(({ key, label, href }) => {
          const here = href != null && isActive(pathname, href);
          // The current page's hand as a button (its submenu folding)
          const hand =
            here && submenu != null && onHand && linkVariant === "LLButtonLeft";
          return (
            <motion.li
              key={label}
              layout={layout ? "position" : undefined}
              transition={{ layout: { duration: 0.35, ease: "easeInOut" } }}
              variants={ITEM_VARIANTS}
              className={hand ? "relative" : undefined}
            >
              <Button
                variant={linkVariant}
                size="xs"
                // pStyle on mobile and desktop
                className={cn(
                  "w-auto h-12 lg:h-12 flex items-center lg:items-baseline px-0 font-baskervilleNeoText text-1 uppercase tracking-wider whitespace-nowrap",
                  linkVariant !== "LLButtonLeft" && "after:content-none",
                  linkClassName,
                  // Its hand is the button below instead
                  hand && "after:content-none",
                )}
                asChild={href != null}
              >
                {href != null ? (
                  <Link
                    href={href}
                    aria-current={isActive(pathname, href) ? "page" : undefined}
                    onClick={close}
                  >
                    {label}
                  </Link>
                ) : (
                  <span>{label}</span>
                )}
              </Button>
              {/* The hand, where the link's own would be (110px + 8px in):
                a click folds the submenu away (or back). Hidden while
                another page's link is hovered (its hand shows there) */}
              {hand && (
                <button
                  type="button"
                  onClick={onHand}
                  aria-expanded={handOpen}
                  aria-label={label}
                  className="absolute top-0 left-[118px] flex h-6 cursor-pointer items-center font-baskervilleNeoDisplay text-[1em] leading-none transition-opacity group-has-[>li>a:not([aria-current=page]):hover]/nav:opacity-0"
                >
                  <span aria-hidden>☜</span>
                </button>
              )}
              {/* Below the current page's link: the submenu, if given
                (folding away and back with the hand; kept, so its lists
                stay as they were) */}
              {here &&
                submenu != null &&
                (hand ? (
                  <motion.div
                    initial={false}
                    animate={
                      handOpen
                        ? { height: "auto", opacity: 1 }
                        : { height: 0, opacity: 0 }
                    }
                    transition={{ duration: 0.3, ease: "easeInOut" }}
                    className="overflow-hidden"
                  >
                    {submenu}
                  </motion.div>
                ) : (
                  submenu
                ))}
            </motion.li>
          );
        })}
      {/* "Korg[n]": opens the cart, its item count raised as the pages'
          counts */}
      {onCart && (
        <motion.li variants={ITEM_VARIANTS}>
          <Button
            variant={linkVariant}
            size="xs"
            className={cn(
              "w-auto h-12 lg:h-12 flex items-center lg:items-baseline px-0 font-baskervilleNeoText text-1 uppercase tracking-wider whitespace-nowrap",
              linkVariant !== "LLButtonLeft" && "after:content-none",
              linkClassName,
            )}
            onClick={onCart}
            aria-label={t("openCart")}
          >
            {t("cartWord")}
            <sup className="ml-0.5 text-[10px] leading-none tracking-normal tabular-nums">
              {totalItems}
            </sup>
          </Button>
        </motion.li>
      )}
      {footer && <motion.li variants={ITEM_VARIANTS}>{footer}</motion.li>}
    </motion.ul>
  );
}

/* ─── SECTION LINKS ─── */

// Each page's sections the submenu jumps to (by element id), with their
// labels, in page order; pages not listed have no submenu
type Section = {
  id: string;
  label:
    | "sectionIntro"
    | "sectionFilter"
    | "sectionShop"
    | "sectionSubscribe"
    | "sectionArticles"
    | "sectionArchive"
    | "sectionThanks"
    | "sectionPlans"
    | "sectionAbout"
    | "sectionEditors";
};
const SECTIONS: Record<string, Section[]> = {
  "/": [
    { id: "intro", label: "sectionIntro" },
    { id: "filter", label: "sectionFilter" },
    { id: "shop", label: "sectionShop" },
    { id: "subscribe", label: "sectionSubscribe" },
  ],
  "/articles": [
    { id: "intro", label: "sectionArticles" },
    { id: "filter", label: "sectionFilter" },
    { id: "archive", label: "sectionArchive" },
  ],
  "/about": [
    { id: "intro", label: "sectionAbout" },
    { id: "editors", label: "sectionEditors" },
  ],
  "/subscribe": [
    { id: "intro", label: "sectionThanks" },
    { id: "plans", label: "sectionPlans" },
  ],
};

// Height (px) of one line-number row (LineNumbers / ColumnNumbers)
const ROW = 24;

// Where the line numbers start on the page (their top edge, row 1), in
// page coordinates; the page's top when they aren't on the page
function lineNumbersTop() {
  const list = document.getElementById("line-numbers");
  return list ? list.getBoundingClientRect().top + window.scrollY : 0;
}

// Desktop submenu, below "Affären" in the nav links (24px padding all
// round): a link to each of the page's
// sections, numbered by the line-number row it starts on — "1.14
// Introduktion", "1.43 Filtrering"… (row = its distance from the top of
// the line numbers ÷ 24px, plus 1, as LineNumbers counts). Measured on the page,
// so the numbers follow the layout (a screen-tall hero moves them),
// remeasured on resize and when the page's height changes. Only the
// sections on the current page (none: no submenu). A click scrolls the
// section's first row to the middle of the screen
function SectionLinks({ pathname }: { pathname: string }) {
  const t = useTranslations("Nav");
  const [rows, setRows] = useState<
    {
      id: string;
      label: Section["label"];
      row: number;
    }[]
  >([]);

  useEffect(() => {
    const measure = () =>
      setRows(
        (SECTIONS[pathname] ?? []).flatMap(({ id, label }) => {
          const el = document.getElementById(id);
          if (!el) return [];
          // Measured from the line numbers' top edge (their row 1), so the
          // rows match theirs exactly
          const origin = lineNumbersTop();
          const box = el.getBoundingClientRect();
          const top = box.top + window.scrollY - origin;
          return [
            {
              id,
              label,
              row: Math.floor(top / ROW) + 1,
            },
          ];
        }),
      );
    // After the page has rendered
    const frame = requestAnimationFrame(measure);
    const observer = new ResizeObserver(measure);
    observer.observe(document.body);
    window.addEventListener("resize", measure);
    return () => {
      cancelAnimationFrame(frame);
      observer.disconnect();
      window.removeEventListener("resize", measure);
    };
  }, [pathname]);

  if (rows.length === 0) return null;
  return (
    <ul className="flex flex-col items-start list-none mt-[24px] pb-[24px] px-[48px]">
      {rows.map(({ id, label, row }) => (
        <li key={id}>
          <a
            href={`#${id}`}
            onClick={(e) => {
              e.preventDefault();
              // Scroll so the section's first row is in the middle of the
              // screen
              const rowTop = lineNumbersTop() + (row - 1) * ROW;
              window.scrollTo({
                top: Math.max(0, rowTop + ROW / 2 - window.innerHeight / 2),
                behavior: "smooth",
              });
            }}
            className="block px-3 pStyle normal-case underline-offset-4 decoration-1 hover:underline"
          >
            {t(label)}
          </a>
        </li>
      ))}
    </ul>
  );
}

/* ─── BACKGROUND PICKER ─── */

// The backgrounds to choose from: `value` is the colour (for paper its
// average, shown while the image loads); `image`, if any, laid over it
// (paper: public/paper_texture_2.jpg)
const BACKGROUNDS: { name: string; value: string; image?: string }[] = [
  { name: "Vit", value: "#ffffff" },
  { name: "Misty-blue", value: "#b5c7eb" },
  { name: "Papper", value: "#f2f2f2", image: "/paper_texture_2.jpg" },
];
const BACKGROUND_KEY = "siteBackground";

// With an image background (html[data-bg-image], its url in --bg-image):
// the page and everything with the site's background (bg-background: the
// bars, the cart, boxes…) show it, fixed to the screen and covering it, so
// it runs on seamlessly under them. Unlayered, so it wins over their
// colour classes
const BACKGROUND_RULE = `html[data-bg-image],
html[data-bg-image] .bg-background {
  background-image: var(--bg-image);
  background-size: cover;
  background-position: center;
  background-attachment: fixed;
}`;

// A circle per background: a click sets the whole site's background
// (--background on <html>, which every bg-background reads), remembered in
// this browser. The chosen one filled in, the others outlined
function BackgroundPicker({ className = "" }: { className?: string }) {
  const [chosen, setChosen] = useState<string>(BACKGROUNDS[0].value);

  // The saved colour, once on load (after hydration on purpose: the
  // server can't read the browser's storage)
  useEffect(() => {
    try {
      const saved = localStorage.getItem(BACKGROUND_KEY);
      // eslint-disable-next-line react-hooks/set-state-in-effect
      if (saved && BACKGROUNDS.some((b) => b.value === saved)) setChosen(saved);
    } catch {
      // No storage: white
    }
  }, []);

  // The rule for image backgrounds, once
  useEffect(() => {
    const style = document.createElement("style");
    style.textContent = BACKGROUND_RULE;
    document.head.appendChild(style);
    return () => style.remove();
  }, []);

  useEffect(() => {
    const root = document.documentElement;
    root.style.setProperty("--background", chosen);
    const image = BACKGROUNDS.find((b) => b.value === chosen)?.image;
    if (image) {
      root.style.setProperty("--bg-image", `url("${image}")`);
      root.setAttribute("data-bg-image", "");
    } else {
      root.style.removeProperty("--bg-image");
      root.removeAttribute("data-bg-image");
    }
    try {
      localStorage.setItem(BACKGROUND_KEY, chosen);
    } catch {
      // Not saved; it still works for this visit
    }
  }, [chosen]);

  return (
    <div className={`flex items-center gap-3 ${className}`}>
      {BACKGROUNDS.map(({ name, value, image }) => (
        <button
          key={value}
          type="button"
          aria-label={name}
          aria-pressed={chosen === value}
          onClick={() => setChosen(value)}
          // The colour, or the image filling the circle
          style={{
            backgroundColor: value,
            backgroundImage: image ? `url("${image}")` : undefined,
            backgroundSize: "cover",
          }}
          className={`size-[16px] cursor-pointer rounded-full border border-foreground transition-shadow hover:ring-1 hover:ring-foreground hover:ring-offset-2 ${chosen === value ? "ring-1 ring-foreground ring-offset-0" : ""}`}
        />
      ))}
    </div>
  );
}

/* ─── MAIN NAV ─── */

export default function LLNav() {
  const pathname = usePathname();
  const [navOpen, setNavOpen] = useState(false);
  // Closed on moving to another page (a submenu's link, on mobile)
  const [navPath, setNavPath] = useState(pathname);
  // The desktop menu's submenu folded away (its hand clicked); open again
  // on moving to another page
  const [submenuShut, setSubmenuShut] = useState(false);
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
  // Desktop: the menu column slid away ("Stäng meny"); marks the page
  // (data-menu-closed) and narrows --layout-ml / --layout-mr, so the
  // layout widens with it
  const [menuClosed, setMenuClosed] = useState(false);
  useEffect(() => {
    const root = document.documentElement;
    root.toggleAttribute("data-menu-closed", menuClosed);
    // Every page's layout (as globals.css): between the menu (w-xs, 20rem)
    // on the left and the cart drawer's room (w-xs too) on the right, so
    // the full width less 640px; 12.5vw each side with the menu closed
    root.style.setProperty("--layout-ml", menuClosed ? "12.5vw" : "20rem");
    root.style.setProperty("--layout-mr", menuClosed ? "12.5vw" : "20rem");
  }, [menuClosed]);

  const { totalItems, drawerOpen, setDrawerOpen } = useCart();
  const t = useTranslations("Nav");
  const tIssue = useTranslations("Issue");

  const [scrolled, setScrolled] = useState(false);
  // The page's scroll (motion's useScroll): whether scrolled at all
  const { scrollY } = useScroll();
  const onScroll = (y: number) => {
    setScrolled(y > 0);
  };
  useMotionValueEvent(scrollY, "change", onScroll);
  // Once on load (a page opened already scrolled)
  useEffect(() => {
    onScroll(window.scrollY);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pathname]);

  // The navbar's height, as --nav-h on the page (desktop), so sticky
  // parts below it (the latest issue's cover and title, the issue page's
  // cover…) move down while the menu's links make it taller
  // The fixed footer's height, as --bottom-nav-h on the page
  // (desktop): the submenus above it grow (pushing the pages below them
  // down) until they reach it, then scroll
  const bottomNavRef = useRef<HTMLElement>(null);
  const bottomMenu = BOTTOM_MENU_PAGES.includes(pathname);
  useEffect(() => {
    const nav = bottomNavRef.current;
    const root = document.documentElement;
    // None on this page: nothing to keep clear of
    if (!nav) {
      root.style.setProperty("--bottom-nav-h", "0px");
      return;
    }
    const observer = new ResizeObserver(() =>
      root.style.setProperty(
        "--bottom-nav-h",
        `${nav.getBoundingClientRect().height}px`,
      ),
    );
    observer.observe(nav);
    return () => {
      observer.disconnect();
      root.style.removeProperty("--bottom-nav-h");
    };
  }, [bottomMenu]);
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

  // Mobile: the header sits right above the page's filter bar (#filter),
  // pushed down there and rising with the page as it scrolls until it
  // reaches the top, where it stays (sticky). The filter bar sticks at
  // 72px (top-18), right under it: the header's bottom (24px down, 48px
  // tall). No filter bar: at the top. Not while the menu is open
  // (Off: the mobile header now stays fixed at the top)
  const mobileHeaderRef = useRef<HTMLDivElement>(null);

  // Word-by-word reveal: only when the site opens on the home page (the
  // nav stays mounted while navigating, so it plays once)
  const [intro] = useState(() => pathname === "/");

  // Mobile logo: typed out on load; scrolled, typed back to "L'—L"
  const lamourText = useTypingAnimation("L'Amour", scrolled, 70, 2);
  const lamortText = useTypingAnimation("La Mort", scrolled, 70, 1);

  // Not in the studio. On an article (/articles/<slug>; not a series'
  // page) only on desktop: hidden on mobile (the article has its own
  // "Stäng")
  // The current page's submenu, below its link in the vertical menu
  // (desktop and the mobile menu): the issues on the home page; the
  // filters on the articles page; an article's or series' own (its series,
  // contents, footnotes, colophon: ArticlesMenu, from the page, renders
  // into the slot)
  const submenu =
    pathname === "/" || pathname.startsWith("/shop/") ? (
      // The same menu on the shop and an issue's page (staying open, the
      // path to the issue opening)
      <ShopSubmenu />
    ) : pathname === "/articles" || pathname.startsWith("/articles/") ? (
      // The same menu on every articles page (staying open as you go
      // deeper, the path to the page opening level by level; an article's
      // own menu under it)
      <ArticlesNavSubmenu />
    ) : undefined;
  // Right below the pages: "sv / en" and "Inställningar +" (which
  // languages' issues and articles show)
  const settings = (
    <div className="flex flex-col items-start">
      <LanguageSettings />
      {/* "Villkor": no page yet (shown as text until there is one) */}
      <span className="font-baskervilleNeoText text-1 leading-6 normal-case tracking-normal">
        {t("terms")}
      </span>
    </div>
  );

  if (pathname.startsWith("/studio")) return null;
  const articlePage =
    pathname.startsWith("/articles/") &&
    !pathname.startsWith("/articles/series/");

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
        // Desktop: 168px tall, 7 rows of 24px, its bottom border (inside)
        // on the same pixels as LineNumbers' line under row 7
        className={`${articlePage ? "max-lg:hidden" : ""} fixed lg:absolute lg:in-data-pdp:fixed lg:in-data-pdp:-translate-y-(--pdp-scroll) lg:in-data-pdp:duration-0 top-0 left-0 right-0 lg:px-10 z-90 flex flex-col transition-[color,background-color,opacity,translate] duration-500 lg:h-auto lg:pointer-events-none lg:[&_a]:pointer-events-auto lg:[&_button]:pointer-events-auto 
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
            className="relative px-0 pt-10 pb-2 bg-transparent in-data-pdp:bg-transparent"
          >
            {/* 12 columns, 12px apart, 40px in: the pages (cols 1–2, top
                left); the logo (centred); Korg (col 12) */}
            <div className="grid grid-cols-12 gap-x-3 items-baseline">
              {/* The logo, in the middle (cols 5–8, centred) */}
              <div className="col-start-5 col-span-4 row-start-1 flex justify-center">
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

              {/* Top left: the pages, one under the other, the hand on their
                  right pointing back at them. Fixed to the screen (40px in
                  from the top and left), staying while the page scrolls;
                  the pages always in view, the submenu scrolling by itself
                  (kept clear of the fixed footer) */}
              <nav
                data-reveal-part="nav"
                // Every button and link in it one 24px line tall (a wrapping
                // title: 24px a line)
                className="col-start-1 col-span-2 row-start-1 lg:fixed lg:top-10 lg:left-10 lg:pointer-events-auto [&_a]:leading-6 [&_button]:leading-6 [&_label]:leading-6"
              >
                <NavLinks
                  key="desktop-links"
                  pathname={pathname}
                  close={() => setNavOpen(false)}
                  linkVariant="LLButtonLeft"
                  // Each 110px wide, the hand (☜) just past that, 8px on: the
                  // same place on every link, whatever its text's length.
                  // Hovering another link moves the hand there (the current
                  // page's hides while another is hovered)
                  linkClassName={`${NAV_BTN} h-6 lg:h-6 relative w-[110px] justify-start after:absolute after:left-full after:ml-2 hover:after:ml-2 focus-visible:after:ml-2 aria-[current=page]:after:ml-2 group-has-[a:hover]/nav:not-hover:aria-[current=page]:after:opacity-0`}
                  exclude={PAGES_ONLY}
                  listClassName="group/nav flex flex-col gap-0 items-start list-none"
                  submenu={submenu}
                  // An issue's page: "Tillbaka" below the links (closes it)
                  footer={
                    pathname.startsWith("/shop/") ? (
                      <button
                        type="button"
                        onClick={() =>
                          window.dispatchEvent(new Event(PDP_CLOSE))
                        }
                        className="mt-6 cursor-pointer font-baskervilleNeoText text-1 normal-case tracking-normal transition-opacity hover:opacity-50"
                      >
                        {tIssue("back")}
                      </button>
                    ) : undefined
                  }
                  handOpen={!submenuShut}
                  onHand={() => setSubmenuShut((v) => !v)}
                />
              </nav>

              {/* The fixed footer: its own menu, fixed bottom left (40px
                  in), grey: "Logga in", "Om LL", "Kassa", "sv / en",
                  "Inställningar +", "Villkor"; opening the settings grows
                  it upwards. Only on the home, articles, about and
                  subscribe pages */}
              {bottomMenu && (
                <nav
                  ref={bottomNavRef}
                  aria-label={t("menu")}
                  className="hidden lg:block fixed bottom-10 left-10 pointer-events-auto text-neutral-400 [&_a]:text-neutral-400 [&_button]:text-neutral-400 [&_a]:leading-6 [&_button]:leading-6 [&_label]:leading-6"
                >
                  <NavLinks
                    key="desktop-rest"
                    pathname={pathname}
                    close={() => setNavOpen(false)}
                    linkVariant="LLButtonLeft"
                    // Each 110px wide, the hand (☜) just past that, 8px on: the
                    // same place on every link, whatever its text's length.
                    // Hovering another link moves the hand there (the current
                    // page's hides while another is hovered)
                    linkClassName={`${NAV_BTN} h-6 lg:h-6 relative w-[110px] justify-start after:absolute after:left-full after:ml-2 hover:after:ml-2 focus-visible:after:ml-2 aria-[current=page]:after:ml-2 group-has-[a:hover]/nav:not-hover:aria-[current=page]:after:opacity-0`}
                    exclude={REST_ONLY}
                    listClassName="group/nav flex flex-col gap-0 items-start list-none"
                    footer={settings}
                  />
                </nav>
              )}

              {/* "Drunk" (the drunk filter), a checkbox: fixed bottom right,
                  40px in */}
              <div className="hidden lg:block fixed bottom-10 right-10 pointer-events-auto [&_label]:leading-6">
                <DrunkToggle />
              </div>

              {/* "Korg[n]" (opens the cart), top right */}
              <div className="col-start-12 row-start-1 flex justify-end">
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
                  <sup className="text-[10px] leading-none tracking-normal tabular-nums">
                    {totalItems}
                  </sup>
                </Button>
              </div>
            </div>
          </div>
        </div>

        {/* ── HEADER (mobile): the logo top left; "Cart" and the menu
            button side by side top right. On mobile's 21px lines: one line down
            (pt-[21px]), each item one line tall, the header three lines
            (63px) ── */}
        <div
          ref={mobileHeaderRef}
          // Fixed at the top (in the fixed bar), not moving with the page.
          // Clicks: the bar around it lets them through, the header itself
          // takes them
          className={`relative flex lg:hidden justify-between items-start w-full shrink-0 h-auto  px-0 top-5 pointer-events-auto transition-colors duration-300 ${navOpen ? "bg-foreground" : ""}`}
        >
          {/* Logo, top left. No pointing hand (the link variant's ::after) */}
          <span
            // Open: dark, as the menu behind it (its text light: navText)
            className={`flex justify-between w-full items-center h-auto pt-0 pl-5 lg:h-12 transition-colors duration-300 ${navOpen ? "bg-foreground border-background" : "bg-transparent border-foreground"}`}
          >
            <Button
              data-reveal-part="mark"
              variant="link"
              size="xs"
              // text-4 while the menu is open (as its top part's links)
              className={`flex items-center justify-start px-0 border-none h-auto font-baskervilleNeoText ${navOpen ? "text-4" : "text-1"} normal-case tracking-normal w-auto after:content-none`}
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
              (superscript), in text-1 as the logo, then the menu button: three lines, a
              cross while the menu is open; no pointing hands */}
            <div data-reveal-part="nav" className="flex items-center">
              <Button
                variant="link"
                size="xs"
                className="w-auto h-[21px] px-3 font-baskervilleNeoText text-1 normal-case tracking-normal after:content-none"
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
                  {t("cartWord")}{" "}
                  <span className="inline-flex align-super text-[10px] leading-none tracking-normal">
                    {totalItems}
                  </span>
                </motion.span>
              </Button>
              <button
                type="button"
                onClick={() => setNavOpen((v) => !v)}
                aria-expanded={navOpen}
                aria-label={navOpen ? t("closeMenu") : t("menu")}
                className="flex size-[21px] shrink-0 cursor-pointer items-center justify-center transition-opacity hover:opacity-60 mr-5"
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
            </div>
          </span>
        </div>

        {/* ── NAV OVERLAY (mobile): the menu filling the screen (dark),
            the links in a column below "Meny", like the desktop menu ── */}
        <div
          // Below the header (which sits 24px down: top-6)
          className={`flex flex-col flex-1 min-h-0 mt-40  px-5 overflow-y-auto overscroll-contain lg:hidden [&_a]:leading-6 [&_button]:leading-6 [&_label]:leading-6 ${navOpen ? "" : "hidden"}`}
        >
          <AnimatePresence>
            {navOpen && (
              <NavLinks
                key="mobile-links"
                pathname={pathname}
                close={() => setNavOpen(false)}
                // A column, larger than the desktop menu's (text-4), 32px
                // rows; its submenu too
                listClassName="flex flex-col items-stretch list-none gap-y-0 w-full text-4 [&_a]:leading-8! [&_button]:leading-8! [&_label]:leading-8!"
                // Full width, the current page's pointing hand (☜) at its
                // right end; light, on the dark menu
                linkVariant="LLButtonLeft"
                linkClassName="h-8 w-full justify-between text-4 normal-case tracking-normal text-white"
                // As the desktop menu: the pages, the current page's
                // submenu below its link
                exclude={PAGES_ONLY}
                submenu={submenu}
              />
            )}
            {navOpen && (
              // Then its own menu, at the bottom (at least 24px below),
              // grey: "Logga in", "Om LL", "Kassa", the settings
              <NavLinks
                key="mobile-rest"
                pathname={pathname}
                close={() => setNavOpen(false)}
                listClassName="mt-auto pt-6 pb-10 flex flex-col items-start list-none gap-y-0 w-full text-neutral-400 [&_a]:text-neutral-400 [&_button]:text-neutral-400"
                linkClassName="h-6 text-1 normal-case tracking-normal"
                exclude={REST_ONLY}
                footer={settings}
              />
            )}
          </AnimatePresence>
        </div>
        {/* Mobile, while the menu is open: "Drunk" (the drunk filter),
            bottom right (40px up, 20px in) */}
        {navOpen && (
          <div className="lg:hidden absolute bottom-10 right-5 pointer-events-auto">
            <DrunkToggle />
          </div>
        )}
      </motion.div>
    </>
  );
}

// The whole menu (the pages, their counts, Korg[n]) in a row, wrapping:
// the hero's (HeroSection). With `fixedFrom` (a breakpoint query): from
// there, fixed at the top of the screen where it sits in the hero's row;
// an invisible copy keeps its place, and the menu takes that copy's left
// edge (a fixed item in a flex row would otherwise jump to its start)
export function HeroMenu({
  className,
  fixedFrom,
}: {
  className?: string;
  fixedFrom?: string;
}) {
  const pathname = usePathname();
  const { setDrawerOpen } = useCart();
  const placeholderRef = useRef<HTMLDivElement>(null);
  const [fixedLeft, setFixedLeft] = useState<number | null>(null);
  useEffect(() => {
    const el = placeholderRef.current;
    if (!fixedFrom || !el) return;
    const query = window.matchMedia(fixedFrom);
    const measure = () =>
      setFixedLeft(
        query.matches ? el.getBoundingClientRect().left + window.scrollX : null,
      );
    measure();
    // Again when the fonts arrive or anything in the row changes size
    // (the logo's width, the pile's…)
    document.fonts.ready.then(measure).catch(() => {});
    const observer = new ResizeObserver(measure);
    observer.observe(document.body);
    observer.observe(el);
    for (const sibling of el.parentElement?.children ?? [])
      observer.observe(sibling);
    query.addEventListener("change", measure);
    return () => {
      observer.disconnect();
      query.removeEventListener("change", measure);
    };
  }, [fixedFrom]);

  const menu = (
    <NavLinks
      pathname={pathname}
      close={() => {}}
      onCart={() => setDrawerOpen(true)}
      listClassName="flex flex-row flex-wrap items-center gap-x-12 list-none"
    />
  );
  // Dark text (the link buttons are light by themselves; in the navbar
  // navText sets it), left-aligned
  const look =
    "[&_a]:text-foreground [&_button]:text-foreground [&_a]:justify-start [&_button]:justify-start " +
    // As the hero's logo: 48px tall, 12px in from each side, 14px text on
    // mobile
    "[&_a]:h-12 [&_button]:h-12 [&_a]:px-3 [&_button]:px-3 max-lg:[&_a]:text-[14px] max-lg:[&_button]:text-[14px] max-lg:[&_a]:leading-[18px] max-lg:[&_button]:leading-[18px] " +
    // Desktop: 18px Baskerville Neo Display, as the hero's logo
    "lg:[&_a]:text-[18px] lg:[&_button]:text-[18px] lg:[&_a]:leading-[24px] lg:[&_button]:leading-[24px] lg:[&_a]:font-baskervilleNeoDisplay lg:[&_button]:font-baskervilleNeoDisplay";
  return (
    <>
      {fixedFrom && (
        <div
          ref={placeholderRef}
          aria-hidden
          inert
          // Only where the menu is fixed (desktop: the breakpoint the
          // hero passes, lg)
          className={`invisible max-lg:hidden ${look} ${className ?? ""}`}
        >
          {menu}
        </div>
      )}
      <nav
        className={`${look} ${fixedLeft != null ? "fixed top-0 z-50" : (className ?? "")}`}
        style={fixedLeft != null ? { left: fixedLeft } : undefined}
      >
        {menu}
      </nav>
    </>
  );
}
