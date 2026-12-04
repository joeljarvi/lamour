"use client";

import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { AnimatePresence, motion } from "motion/react";
import { useTranslations } from "next-intl";
import {
  PortableText,
  type PortableTextBlock,
  type PortableTextComponents,
} from "@portabletext/react";
import { Link } from "@/i18n/navigation";
import { articleTitle } from "@/lib/articleTitle";
import { FOOTNOTE_EVENT, type Footnote } from "@/lib/footnotes";
import { bySeriesPart, useArticles } from "@/lib/contexts/ArticlesContext";

// No underline or italic on hover: moved 8px right (ml-2); italic only
// when it's the current page
export const LINK =
  "hover:ml-2 aria-[current=page]:italic transition-[margin,opacity]";
// Not the current one: faded, full strength on hover
export const FADED = "opacity-50 hover:opacity-100";

// Opening and closing a submenu: its height and opacity
export const FOLD = {
  initial: { height: 0, opacity: 0 },
  animate: { height: "auto", opacity: 1 },
  exit: { height: 0, opacity: 0 },
  transition: { duration: 0.3, ease: "easeInOut" },
} as const;

// An interview's sections, numbered 1, 2, 3… in a row (wrapping), each
// scrolling to its place in the text; the one being read at full
// strength, the rest faded
// 1 → "I", 4 → "IV", 14 → "XIV"…
function roman(n: number) {
  const table: [number, string][] = [
    [1000, "M"],
    [900, "CM"],
    [500, "D"],
    [400, "CD"],
    [100, "C"],
    [90, "XC"],
    [50, "L"],
    [40, "XL"],
    [10, "X"],
    [9, "IX"],
    [5, "V"],
    [4, "IV"],
    [1, "I"],
  ];
  let out = "";
  for (const [value, numeral] of table)
    while (n >= value) {
      out += numeral;
      n -= value;
    }
  return out;
}

// Scrolls a key to the top of the screen (40px down: its scroll margin);
// the menu's lists don't fold away meanwhile (that would stop it): until
// when, on <html>, read by the folding
function scrollToKey(id: string, offset = 40) {
  const el = document.getElementById(id);
  if (!el) return;
  document.documentElement.dataset.jumpingUntil = String(Date.now() + 1500);
  window.scrollTo({
    top: window.scrollY + el.getBoundingClientRect().top - offset,
    behavior: "smooth",
  });
}

// A key's text as previewed in the list: only its first three letters when
// they're all capitals (e.g. "STI" from "STIG LARSSON"), else all of it
function keyPreview(text: string) {
  const t = text.trim();
  return /^\p{Lu}{3}/u.test(t) ? t.slice(0, 3) : t;
}

function Sections({
  heading,
  back,
  open,
  onToggle,
}: {
  // The interview's title and author
  heading: React.ReactNode;
  back: React.ReactNode;
  // The keys shown (folding away while the page scrolls down)
  open: boolean;
  onToggle: () => void;
}) {
  // The sections: each key in the text with its id (SanityPortableText),
  // in order, found once it's on the page
  const [ids, setIds] = useState<{ id: string; text: string }[]>([]);
  const t = useTranslations("Article");
  const [active, setActive] = useState(0);
  useEffect(() => {
    // The keys in the text, in order: a key paragraph with a named key in
    // it counts once (by that name), and keys one right after the other
    // (consecutive lines or paragraphs marked as keys) are one key, from
    // its first line
    const groups = () => {
      const els = Array.from(
        document.querySelectorAll<HTMLElement>("[data-section='key']"),
      ).filter((el) => !el.querySelector("[data-section='key']"));
      const out: { el: HTMLElement; name: string; text: string }[] = [];
      let prevBlock: Element | null = null;
      for (const el of els) {
        // The paragraph (or heading…) it's in: a key paragraph itself, or
        // the one a named key's words are in
        const block = el.closest("p, h1, h2, h3, blockquote, li") ?? el;
        const last = out[out.length - 1];
        const text = el.textContent?.trim() ?? "";
        if (
          last &&
          prevBlock &&
          (block === prevBlock || prevBlock.nextElementSibling === block)
        ) {
          last.text += ` ${text}`;
          last.name ||= el.dataset.keyName ?? "";
        } else out.push({ el, name: el.dataset.keyName ?? "", text });
        prevBlock = block;
      }
      return out;
    };
    // After the text has rendered on purpose (it's read from the page)
    setIds(
      groups().map((g) => ({
        id: g.el.id,
        // A named key's name, else the key's own text (just its first
        // three letters when all are capitals)
        text: g.name || keyPreview(g.text),
      })),
    );
    // The one being read: the last whose top is above 80px from the
    // screen's top (where a jump puts it: 40px down), the first until then
    const update = () => {
      let current = 0;
      groups().forEach((g, i) => {
        if (g.el.getBoundingClientRect().top < 80) current = i;
      });
      setActive(current);
    };
    update();
    document.addEventListener("scroll", update, {
      capture: true,
      passive: true,
    });
    return () =>
      document.removeEventListener("scroll", update, { capture: true });
  }, []);
  const jump = (i: number) => scrollToKey(ids[i].id);

  return (
    <>
      {heading}
      {/* "Innehåll" with "+" / "−", 40px below, showing and hiding the
          keys */}
      <div className="mt-10">
        <Heading label={t("contents")} open={open} onToggle={onToggle} />
      </div>
      {/* One under the other, 4px apart, as I, II, III… with their text;
          40px under "Innehåll", folding away */}
      <Fold open={open}>
        <ol className="flex flex-col gap-y-1 list-none">
          {ids.map(({ id, text }, i) => (
            <li key={id} className="min-w-0">
              <a
                href={`#${id}`}
                onClick={(e) => {
                  e.preventDefault();
                  jump(i);
                }}
                aria-current={i === active ? "location" : undefined}
                // The numeral, then the key's text on one line, cut short
                // with "…"
                className={`${LINK} flex min-w-0 items-baseline gap-x-3 ${i === active ? "italic" : FADED}`}
              >
                <span className="shrink-0">{roman(i + 1)}</span>
                <span className="min-w-0 truncate">{text}</span>
              </a>
            </li>
          ))}
        </ol>
      </Fold>
      {/* The keys before and after the one being read, and "Tillbaka
          till artiklar": always showing, 40px down */}
      <div className="mt-10 flex flex-wrap items-baseline gap-x-5 gap-y-5">
        {active > 0 && (
          <button
            type="button"
            onClick={() => jump(active - 1)}
            className={`${LINK} cursor-pointer`}
          >
            {t("prevInSeries")}
          </button>
        )}
        {active < ids.length - 1 && (
          <button
            type="button"
            onClick={() => jump(active + 1)}
            className={`${LINK} cursor-pointer`}
          >
            {t("nextInSeries")}
          </button>
        )}
        {back}
      </div>
    </>
  );
}

// The article pages' menu (desktop, on the left), for an article in a
// series or a series' page:
//   the series' title (to its page) with "+" / "−", and its parts below
//   (this one at full strength and italic, the rest faded), folding away
//   while the page scrolls down and back when it scrolls up (or at the top)
//   always showing, 40px down: on an article, its part ("2  /14") with
//   "Föregående" and "Nästa"; "Tillbaka till artiklar"
// An interview outside a series: its title, its keys as I, II, III… (each
// to its place in the text), "Tillbaka till artiklar"
// Nothing for another article outside a series but "Tillbaka till
// artiklar"
export type InterviewNav = {
  title: React.ReactNode;
  subtitle?: string | null;
  author?: { name: string; slug: { current: string } } | null;
};

export default function ArticlesSubmenu({
  pathname,
  interview,
  colophon,
  colophonLang,
  footnotes,
}: {
  pathname: string;
  interview?: InterviewNav;
  // The article's colophon (Portable Text): under "Kolofon", last
  colophon?: PortableTextBlock[];
  // Its language ("sv" / "en"), as its lang attribute
  colophonLang?: string;
  // Its footnotes (numbered): under "Fotnoter", before "Kolofon"
  footnotes?: Footnote[];
}) {
  const t = useTranslations("Article");
  const { articles, series } = useArticles();
  const [colophonOpen, setColophonOpen] = useState(false);

  // The article or series page we're on
  const seriesSlug = pathname.match(/^\/articles\/series\/([^/]+)/)?.[1];
  const articleSlug = seriesSlug
    ? undefined
    : pathname.match(/^\/articles\/([^/]+)/)?.[1];
  const article = articleSlug
    ? articles.find((a) => a.slug.current === articleSlug)
    : undefined;
  const currentSlug = seriesSlug ?? article?.series?.slug.current;
  const current = series.find((s) => s.slug.current === currentSlug);
  const parts = currentSlug
    ? articles
        .filter((a) => a.series?.slug.current === currentSlug)
        .sort(bySeriesPart)
    : [];

  // The parts open (by default) or closed with "+" / "−"; folded away
  // while the page scrolls down, back when it scrolls up (or at the top)
  const [open, setOpen] = useState(true);
  const [folded, setFolded] = useState(false);
  useEffect(() => {
    // Where each scrolling box (or the page) was last; scroll events
    // don't bubble, so caught on the way down
    const lastOf = new WeakMap<EventTarget, number>();
    const onScroll = (e: Event) => {
      const target = e.target ?? document;
      const y =
        target instanceof HTMLElement ? target.scrollTop : window.scrollY;
      const last = lastOf.get(target) ?? (target === document ? 0 : y);
      const dy = y - last;
      // A jump to a key under way: left as it is
      if (
        Date.now() < Number(document.documentElement.dataset.jumpingUntil ?? 0)
      ) {
        lastOf.set(target, y);
        return;
      }
      if (y <= 4) setFolded(false);
      else if (dy > 4) setFolded(true);
      else if (dy < -4) setFolded(false);
      if (Math.abs(dy) > 4) lastOf.set(target, y);
    };
    document.addEventListener("scroll", onScroll, {
      capture: true,
      passive: true,
    });
    return () =>
      document.removeEventListener("scroll", onScroll, { capture: true });
  }, []);
  const shown = open && !folded;

  const back = (
    <Link href="/articles" className={LINK}>
      {t("backToArticles")}
    </Link>
  );

  return (
    <motion.div {...FOLD} className="overflow-hidden">
      <div className="flex flex-col font-baskervilleNeoText text-1">
        {current && parts.length > 0 ? (
          <>
            {/* The series' title (to its page); "Innehåll" with "+" /
                "−", 40px below, showing and hiding its parts */}
            <Link
              href={`/articles/series/${current.slug.current}`}
              className={`${LINK} self-start`}
            >
              {current.title}
            </Link>
            <div className="mt-10">
              <Heading
                label={t("contents")}
                open={shown}
                onToggle={() => {
                  setFolded(false);
                  setOpen(!shown);
                }}
              />
            </div>
            <Fold open={shown}>
              <ul className="flex flex-col gap-y-1 list-none">
                {parts.map((a) => (
                  <ArticleItem
                    key={a._id}
                    article={a}
                    here={a.slug.current === articleSlug}
                  />
                ))}
              </ul>
            </Fold>
            {/* Always showing */}
            <div className="mt-10 flex flex-wrap items-baseline gap-x-5 gap-y-5">
              <PartLine parts={parts} articleSlug={articleSlug} />
              {back}
            </div>
          </>
        ) : interview ? (
          // An interview: its title, its keys (I, II…, each to its place
          // in the text; "+" / "−" and folding away on scroll, as a
          // series' parts), then "Föregående" and "Nästa" (the keys before
          // and after the one being read) with "Tillbaka till artiklar",
          // 40px apart
          <div className="flex flex-col">
            <Sections
              heading={
                // The title (and subtitle, after a dash), the author 20px
                // below (to their page)
                <div className="flex flex-col gap-5">
                  <p className="italic">
                    {interview.title}
                    {interview.subtitle && <> — {interview.subtitle}</>}
                  </p>
                  {interview.author && (
                    <Link
                      href={`/authors/${interview.author.slug.current}`}
                      className={`${LINK} self-start`}
                    >
                      {interview.author.name}
                    </Link>
                  )}
                </div>
              }
              back={back}
              open={shown}
              onToggle={() => {
                setFolded(false);
                setOpen(!shown);
              }}
            />
          </div>
        ) : (
          back
        )}

        {footnotes && footnotes.length > 0 && (
          <FootnoteList footnotes={footnotes} />
        )}

        {/* "Kolofon" with "+" / "−" (closed from the start), 40px down:
            the article's credits and notes */}
        {colophon && colophon.length > 0 && (
          <>
            <div className="mt-10">
              <Heading
                label={t("colophonTitle")}
                open={colophonOpen}
                onToggle={() => setColophonOpen((v) => !v)}
              />
            </div>
            <Fold open={colophonOpen}>
              <div lang={colophonLang} className="flex flex-col gap-y-3 pr-5">
                <PortableText
                  value={colophon}
                  components={COLOPHON_COMPONENTS}
                />
              </div>
            </Fold>
          </>
        )}
      </div>
    </motion.div>
  );
}

// "Fotnoter" with "+" / "−" (closed from the start), 40px down: each
// footnote, its number and its note (the number back to its place in the
// text). A footnote's number in the text (FootnoteRef) opens the list and
// shows that note, in italics
function FootnoteList({ footnotes }: { footnotes: Footnote[] }) {
  const t = useTranslations("Article");
  const [open, setOpen] = useState(false);
  const [shown, setShown] = useState<string | null>(null);
  useEffect(() => {
    const onNote = (e: Event) => {
      const key = (e as CustomEvent<string>).detail;
      setOpen(true);
      setShown(key);
      // Once the list has opened: the note brought into view in the menu
      window.setTimeout(
        () =>
          document
            .getElementById(`fn-${key}`)
            ?.scrollIntoView({ behavior: "smooth", block: "nearest" }),
        350,
      );
    };
    window.addEventListener(FOOTNOTE_EVENT, onNote);
    return () => window.removeEventListener(FOOTNOTE_EVENT, onNote);
  }, []);
  return (
    <>
      <div className="mt-10">
        <Heading
          label={t("footnotes")}
          open={open}
          onToggle={() => setOpen((v) => !v)}
        />
      </div>
      <Fold open={open}>
        <ol className="flex flex-col gap-y-3 list-none pr-5">
          {footnotes.map((f) => (
            <li
              key={f.key}
              id={`fn-${f.key}`}
              className={`flex items-baseline gap-x-3 ${shown === f.key ? "italic" : ""}`}
            >
              <a
                href={`#fnref-${f.key}`}
                onClick={(e) => {
                  e.preventDefault();
                  setShown(f.key);
                  scrollToKey(`fnref-${f.key}`, window.innerHeight / 3);
                }}
                className={`${LINK} shrink-0`}
              >
                {f.n}
              </a>
              <p className="min-w-0 hyphens-auto">{f.text}</p>
            </li>
          ))}
        </ol>
      </Fold>
    </>
  );
}

// The colophon's text: plain paragraphs (empty ones left out), links
// underlined (opening in a new tab, except e-mail addresses)
const COLOPHON_COMPONENTS: PortableTextComponents = {
  block: {
    normal: ({ children, value }) =>
      value.children?.some(
        (c) => "text" in c && typeof c.text === "string" && c.text.trim(),
      ) ? (
        <p className="hyphens-auto">{children}</p>
      ) : null,
  },
  marks: {
    link: ({ children, value }) => {
      const href: string = value?.href ?? "";
      const mail = href.startsWith("mailto:");
      return (
        <a
          href={href}
          className="underline underline-offset-4"
          {...(mail ? {} : { target: "_blank", rel: "noopener noreferrer" })}
        >
          {children}
        </a>
      );
    },
  },
};

// On a series' part: its part ("2  /14", 8px apart, the total light grey),
// "Föregående" and "Nästa" (each only when there is one)
function PartLine({
  parts,
  articleSlug,
}: {
  parts: { slug: { current: string } }[];
  articleSlug?: string;
}) {
  const t = useTranslations("Article");
  const i = parts.findIndex((a) => a.slug.current === articleSlug);
  if (i < 0) return null;
  const prev = parts[i - 1];
  const next = parts[i + 1];
  return (
    <div className="flex items-baseline gap-x-5">
      <span
        aria-label={t("part", { n: i + 1, total: parts.length })}
        className="inline-flex items-baseline gap-x-2"
      >
        <span>{i + 1}</span>
        <span className="text-neutral-300">/{parts.length}</span>
      </span>
      <span className="flex items-baseline gap-x-3 whitespace-nowrap">
        {prev && (
          <Link href={`/articles/${prev.slug.current}`} className={LINK}>
            {t("prevInSeries")}
          </Link>
        )}
        {next && (
          <Link href={`/articles/${next.slug.current}`} className={LINK}>
            {t("nextInSeries")}
          </Link>
        )}
      </span>
    </div>
  );
}

// The menu as a column on an article's or a series' page (desktop): on
// the left (cols 1–3, 40px in, 20px padding), 40px under the navbar's three
// links (40px down, a line each), the length of the box it's placed in
// (positioned against it), sticking 40px from the screen's top while it
// scrolls (scrolling itself when taller than the screen)
// The nav's slot for a page's own submenu (LLNav: under "Artiklar" on
// article and series pages); ArticlesMenu renders into it
// The nav's slots for a page's own submenu (LLNav: under "Artiklar" on
// article and series pages, in the desktop menu and the mobile one);
// ArticlesMenu renders into the one shown. A slot coming or going says so
// (SLOT_EVENT), so the submenu moves to the one now shown
const SLOT_EVENT = "nav-submenu-slot";

export function NavSubmenuSlot({ className }: { className?: string }) {
  useEffect(() => {
    window.dispatchEvent(new Event(SLOT_EVENT));
    // After it's gone from the page
    return () => {
      setTimeout(() => window.dispatchEvent(new Event(SLOT_EVENT)));
    };
  }, []);
  return <div data-nav-submenu-slot className={className} />;
}

export function ArticlesMenu({
  pathname,
  interview,
  colophon,
  colophonLang,
  footnotes,
}: {
  pathname: string;
  interview?: InterviewNav;
  colophon?: PortableTextBlock[];
  colophonLang?: string;
  footnotes?: Footnote[];
}) {
  // The slot shown (the desktop menu's, or the mobile one's while it's
  // open); none: nowhere
  const [slot, setSlot] = useState<HTMLElement | null>(null);
  useEffect(() => {
    const find = () =>
      setSlot(
        Array.from(
          document.querySelectorAll<HTMLElement>("[data-nav-submenu-slot]"),
        ).find((el) => el.getClientRects().length > 0) ?? null,
      );
    find();
    window.addEventListener(SLOT_EVENT, find);
    window.addEventListener("resize", find);
    return () => {
      window.removeEventListener(SLOT_EVENT, find);
      window.removeEventListener("resize", find);
    };
  }, [pathname]);
  if (!slot) return null;
  // In the nav's vertical menu, under "Artiklar"
  return createPortal(
    <ArticlesSubmenu
      pathname={pathname}
      interview={interview}
      colophon={colophon}
      colophonLang={colophonLang}
      footnotes={footnotes}
    />,
    slot,
  );
}

// An open list below its heading (folding open and closed), 20px in and
// 40px down
function Fold({
  open,
  children,
}: {
  open: boolean;
  children: React.ReactNode;
}) {
  return (
    <AnimatePresence initial={false}>
      {open && (
        <motion.div key="fold" {...FOLD} className="overflow-hidden">
          <div className="flex flex-col pt-10 pl-5">{children}</div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

// An article in a list: its title, to it (faded unless it's this page)
function ArticleItem({
  article,
  here,
}: {
  article: { slug: { current: string }; title: string };
  here: boolean;
}) {
  return (
    <li>
      <Link
        href={`/articles/${article.slug.current}`}
        aria-current={here ? "page" : undefined}
        className={`${LINK} ${here ? "italic" : FADED}`}
      >
        {articleTitle(article.title)}
      </Link>
    </li>
  );
}

// A collapsible list's heading: its label (a link, when it has a page) and
// "+" / "−", opening and closing the list
export function Heading({
  label,
  href,
  open,
  onToggle,
  faded = false,
}: {
  label: string;
  href?: string;
  open: boolean;
  onToggle: () => void;
  // The label faded (full strength on hover), e.g. a series not current
  faded?: boolean;
}) {
  return (
    // "Serier+": the "+" right after the label
    <div className="flex items-baseline">
      {href ? (
        <Link
          href={href}
          className={`${LINK} ${faded ? FADED : ""} ${open ? "italic" : ""}`}
        >
          {label}
        </Link>
      ) : (
        // Italic on hover and while its list is open
        <button
          type="button"
          onClick={onToggle}
          className={`cursor-pointer hover:italic ${open ? "italic" : ""}`}
        >
          {label}
        </button>
      )}
      <button
        type="button"
        onClick={onToggle}
        aria-expanded={open}
        aria-label={label}
        className="cursor-pointer"
      >
        {open ? "−" : "+"}
      </button>
    </div>
  );
}
