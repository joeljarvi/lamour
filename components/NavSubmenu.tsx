"use client";

import { createContext, useContext, useEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { useLocale, useTranslations } from "next-intl";
import { Link, TO_GRID, usePathname, useRouter } from "@/i18n/navigation";
import { useIssues, type Issue } from "@/lib/contexts/IssuesContext";
import {
  bySeriesPart,
  useArticles,
  type Article,
} from "@/lib/contexts/ArticlesContext";
import { issueNumberLabel, issueTitleCase } from "@/lib/issueTitle";
import { articleTitle } from "@/lib/articleTitle";
import { LANGUAGES, useLanguageFilter } from "@/lib/languageFilter";
import { contributorsOf, useShopFilter } from "@/lib/shopFilter";
import { useArticleSearch } from "@/lib/articleSearch";
import { PDP_CLOSE } from "@/lib/pdpEvents";
import {
  FADED,
  FOLD,
  Heading,
  LINK,
  NavSubmenuSlot,
  PLAIN,
} from "./ArticlesSubmenu";

// The desktop nav's submenu, below the current page's link: on the home
// page all the issues, on the articles page the series, the categories and
// all the articles; each list collapsible ("+" / "−"). One column of the
// grids below wide (their first column is left free for it); text-2 at
// every level. Indented 20px under its link (its lists
// another 20px each). Not a scroll
// container itself: its long lists are (SCROLL_LIST)
// A long list: a scroll box at most 240px tall, its rows fading out at its
// top (8px) and bottom (16px) edges (a mask, so on any background)
const SCROLL_LIST =
  "my-2.5 max-h-60 overflow-y-auto scrollbar-none mask-[linear-gradient(to_bottom,transparent,black_8px,black_calc(100%-16px),transparent)]";

// The current page's submenu, below the main menu's three links: 20px
// in, above and below (each level in it another 20px in). No swashes on its italics (the site's italics have them: globals.css)
// Desktop: all its text neutral-800 (its links and buttons too, over the
// navbar's own colour for them: !)
const WRAP_TEXT =
  "flex flex-col lg:text-neutral-800 lg:[&_a]:text-neutral-800! lg:[&_button]:text-neutral-800! w-full lg:w-full whitespace-normal font-baskervilleNeoText text-2 normal-case tracking-normal [font-feature-settings:normal] [&_*]:[font-feature-settings:normal]";
const WRAP = `py-5 pl-5 ${WRAP_TEXT}`;

function Fold({
  open,
  children,
  gap = "py-2.5",
  className = "",
}: {
  open: boolean;
  children: React.ReactNode;
  // Added to its list (e.g. a max width)
  className?: string;
  // Extra classes for its list (no gap between rows); 10px above and
  // below it (padding: inside the fold, so it folds away too) unless set
  gap?: string;
}) {
  return (
    <AnimatePresence initial={false}>
      {open && (
        <motion.div key="fold" {...FOLD} className="overflow-hidden">
          <ul className={`flex flex-col ${gap} pl-5 list-none ${className}`}>
            {children}
          </ul>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

// The lists right inside an accordion section ("Filter"): which one is
// open (by its label; one at a time). null: not in one
const Accordion = createContext<{
  open: string | null;
  setOpen: (label: string | null) => void;
} | null>(null);

// The first submenu's lists (Alla nummer, Medverkande…; Serier,
// Dikter…), one under another: one open at a time
function OneOpen({ children }: { children: React.ReactNode }) {
  const [open, setOpen] = useState<string | null>(null);
  return (
    <Accordion.Provider value={{ open, setOpen }}>
      <ul className="flex flex-col list-none">{children}</ul>
    </Accordion.Provider>
  );
}

// A heading with its list, closed to begin with (unless defaultOpen).
// Right inside an accordion: open only while it's the one open there.
// `accordion`: the lists right inside it open one at a time
// Closes the issue page open over the grid (IssuePage listens)
const closePdp = () => window.dispatchEvent(new Event(PDP_CLOSE));

function Section({
  label,
  href,
  children,
  defaultOpen = false,
  gap,
  accordion = false,
  reveal,
  onHeading,
  headingClassName,
}: {
  label: string;
  href?: string;
  children: React.ReactNode;
  defaultOpen?: boolean;
  gap?: string;
  accordion?: boolean;
  // Opened whenever this changes to something (e.g. the page's path, on
  // the page it leads to): the menu opening level by level as you go
  // deeper
  reveal?: string | false;
  // Called on a click of its heading in place of opening/closing it
  // (given that, to do as well, and whether it's open)
  onHeading?: (toggle: () => void, open: boolean) => void;
  // Added to its heading's row (e.g. a smaller size, deeper in)
  headingClassName?: string;
}) {
  const group = useContext(Accordion);
  const [ownOpen, setOwnOpen] = useState(defaultOpen);
  const open = group ? group.open === label : ownOpen;
  useEffect(() => {
    if (!reveal) return;
    // After the page has changed on purpose (opening the path to it)
    if (group) group.setOpen(label);
    else setOwnOpen(true);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [reveal]);
  const toggle = () =>
    group ? group.setOpen(open ? null : label) : setOwnOpen((o) => !o);
  // Its own lists' open one (when an accordion)
  const [openChild, setOpenChild] = useState<string | null>(null);
  return (
    <div>
      <Heading
        label={label}
        href={href}
        open={open}
        onToggle={onHeading ? () => onHeading(toggle, open) : toggle}
        className={headingClassName}
      />
      {/* Lists deeper down are on their own again (null), unless this is
          an accordion */}
      <Accordion.Provider
        value={accordion ? { open: openChild, setOpen: setOpenChild } : null}
      >
        {/* Its list (Alla nummer's, Medverkande's, Serier's…): at most
            15rem wide */}
        <Fold open={open} gap={gap} className="max-w-60">
          {children}
        </Fold>
      </Accordion.Provider>
    </div>
  );
}

// The page we're on, in a list: moved 8px right, as the others on hover
const ACTIVE = "ml-2";

// The row of the page we're on: its list (a scroll box) scrolled to it, a
// row above it showing, unless it's in view already; once the menu is there
// (it opens on arriving)
function useScrolledTo(here: boolean) {
  const ref = useRef<HTMLLIElement>(null);
  useEffect(() => {
    if (!here) return;
    const frame = requestAnimationFrame(() => {
      const row = ref.current;
      const list = row?.parentElement;
      if (!row || !list) return;
      const top =
        row.getBoundingClientRect().top - list.getBoundingClientRect().top;
      // In view: clear of the list's faded edges
      if (top >= 0 && top + 40 <= list.clientHeight) return;
      list.scrollTop += top - 30;
    });
    return () => cancelAnimationFrame(frame);
  }, [here]);
  return ref;
}

// An issue in "Alla nummer": its number and title, to its page
function IssueLink({ issue, here }: { issue: Issue; here: boolean }) {
  const ref = useScrolledTo(here);
  return (
    <li ref={ref}>
      <Link
        href={`/shop/${issue.slug.current}`}
        aria-current={here ? "page" : undefined}
        // text-2, as the other lists: the number in a column of its own
        // (wide enough for "22/23."), the titles lined up after it
        className={`${LINK} ${here ? ACTIVE : FADED} flex items-baseline gap-2 text-2`}
      >
        <span className="w-12 shrink-0 tabular-nums">
          {issueNumberLabel(issue, { hash: false })}.
        </span>
        {/* On one line, cut short with "…" if too long */}
        <span className="min-w-0 truncate">{issueTitleCase(issue.title)}</span>
      </Link>
    </li>
  );
}

// An article in a list: its title, to it; the page we're on moved
// right (ACTIVE). There, with `slot`: the article's own menu below it
// (its keys, footnotes, colophon: ArticlesMenu, from the page, renders
// into the slot), the deepest level
function ArticleLink({
  article,
  here = false,
  slot = false,
}: {
  article: Article;
  here?: boolean;
  slot?: boolean;
}) {
  const ref = useScrolledTo(here);
  return (
    <li ref={ref}>
      <Link
        href={`/articles/${article.slug.current}`}
        aria-current={here ? "page" : undefined}
        // A block: moved right as a whole when it wraps
        className={`${LINK} block text-2 ${here ? ACTIVE : FADED}`}
      >
        {articleTitle(article.title)}
      </Link>
      {here && slot && (
        <NavSubmenuSlot className="pl-5 w-full whitespace-normal" />
      )}
    </li>
  );
}

// "Språk": which languages' issues and articles show, "Alla språk",
// Svenska or Engelska; the chosen one moved right, as the current issue
function LanguageFilter() {
  const tf = useTranslations("Filter");
  const { choice, choose } = useLanguageFilter();
  return (
    <li>
      <Section label={tf("language")}>
        {(["all", ...LANGUAGES] as const).map((option) => (
          <li key={option}>
            <button
              type="button"
              aria-pressed={option === choice}
              onClick={() => choose(option)}
              className={`cursor-pointer text-left transition-[margin,opacity] hover:ml-2 text-2 ${option === choice ? "ml-2" : ""}`}
            >
              {option === "all"
                ? tf("allLanguagesOption")
                : tf("languageName", { language: option })}
            </button>
          </li>
        ))}
      </Section>
    </li>
  );
}

// The vertical menu, below the pages: the site's language ("sv / en": the
// current one at full strength, the other faded, the same page in it)
export function LanguageSettings() {
  const locale = useLocale();
  const pathname = usePathname();
  return (
    <div className="flex flex-col w-full lg:w-full whitespace-normal font-baskervilleNeoText text-2 normal-case tracking-normal">
      {/* "SV / EN" (capitals) */}
      <div data-menu-row className="flex items-baseline gap-x-1 uppercase">
        {(["sv", "en"] as const).map((l, i) => (
          <span key={l} className="flex items-baseline gap-x-1">
            {i > 0 && <span aria-hidden>/</span>}
            {l === locale ? (
              <span aria-current="true">{l}</span>
            ) : (
              <Link
                href={pathname}
                locale={l}
                className={`${FADED} transition-opacity`}
              >
                {l}
              </Link>
            )}
          </span>
        ))}
      </div>
    </div>
  );
}

// "Sök": opens the search above the grid (and closes it, emptied);
// faded on hover
function SearchButton({
  open,
  onToggle,
  className = "",
}: {
  open: boolean;
  onToggle: () => void;
  className?: string;
}) {
  const t = useTranslations("Filter");
  return (
    <button
      type="button"
      onClick={onToggle}
      aria-expanded={open}
      className={`${className} cursor-pointer text-left ${PLAIN}`}
    >
      {t("search")}
    </button>
  );
}

// The hand pointing left before "Tillbaka" and "Tillbaka till artiklar"
// (the main menu's, 20px before the text)
function BackHand() {
  return (
    <span aria-hidden className="font-baskervilleNeoDisplay leading-none">
      ☜
    </span>
  );
}

export function ShopSubmenu() {
  const t = useTranslations("Nav");
  const { matches } = useLanguageFilter();
  // An issue's page (deeper in): its path opens on arriving (Filter →
  // Alla nummer, the issue moved right); filtering or searching from there goes
  // back to the shop
  const pathname = usePathname();
  const router = useRouter();
  const issueSlug = pathname.match(/^\/shop\/([^/]+)/)?.[1];
  const revealIf = (on: boolean) => (on ? pathname : false);
  const toShop = () => {
    if (pathname !== "/") router.push(...TO_GRID);
  };
  // Those in the site's language (unless all are), and always the one
  // we're on
  const issues = useIssues().filter(
    (i) => matches(i.language) || i.slug.current === issueSlug,
  );
  const sorted = [...issues].sort((a, b) => b.issueNumber - a.issueNumber);
  const tf = useTranslations("Filter");
  const { searchOpen, setSearchOpen, chosen, toggleContributor } =
    useShopFilter();
  // Every contributor across the issues shown, once each, A–Ö
  const contributors = [...new Set(issues.flatMap(contributorsOf))].sort(
    (a, b) => a.localeCompare(b, "sv"),
  );
  return (
    <div className={WRAP}>
      {/* Alla nummer, Medverkande (each name narrowing the grid to their
          issues, several at once; chosen ones full strength, the rest
          faded) and "Sök"; one list open at a time */}
      <OneOpen>
        {/* Alla nummer, newest first, each to its page */}
        <li>
          <Section
            label={t("allIssues")}
            gap={SCROLL_LIST}
            reveal={revealIf(issueSlug != null)}
            // On an issue's page: back to the grid (the page closes; the
            // list stays open)
            onHeading={issueSlug != null ? closePdp : undefined}
          >
            {sorted.map((issue) => (
              <IssueLink
                key={issue._id}
                issue={issue}
                here={issue.slug.current === issueSlug}
              />
            ))}
          </Section>
        </li>
        <li>
          <Section
            label={tf("contributors")}
            gap={SCROLL_LIST}
            // On an issue's page: back to the grid, the names opened
            onHeading={
              issueSlug != null
                ? (toggle, open) => {
                    closePdp();
                    if (!open) toggle();
                  }
                : undefined
            }
          >
            {contributors.map((name) => {
              const on = chosen.includes(name);
              return (
                <li key={name}>
                  <button
                    type="button"
                    aria-pressed={on}
                    onClick={() => {
                      toggleContributor(name);
                      toShop();
                    }}
                    className={`cursor-pointer text-left transition-[margin,opacity] hover:ml-2 text-2 ${on ? "" : FADED}`}
                  >
                    {name}
                  </button>
                </li>
              );
            })}
          </Section>
        </li>
        {/* Which languages' issues and articles show, above "Sök" */}
        <LanguageFilter />
        {/* "Sök", last */}
        <li>
          <SearchButton
            open={searchOpen}
            onToggle={() => {
              // On an issue's page: to the shop, its search open
              if (pathname !== "/") {
                setSearchOpen(true);
                toShop();
              } else setSearchOpen(!searchOpen);
            }}
          />
        </li>
      </OneOpen>
      {/* On an issue's page, 20px below: "Tillbaka", closing the page
          (back to the grid). Mobile only: on desktop it's below the
          menu (LLNav) */}
      {issueSlug != null && (
        <button
          type="button"
          data-menu-row
          onClick={closePdp}
          className={`mt-5 flex lg:hidden cursor-pointer items-baseline gap-x-5 self-start text-left ${PLAIN}`}
        >
          <BackHand />
          {t("back")}
        </button>
      )}
    </div>
  );
}

const CATEGORIES = ["interview", "poem"] as const;

// Where the page we're on (a series' or an article's) is among the articles:
// its slug, its series', and the list it's in (`home`: its series, a
// category, or all of them A–Ö); with the articles and series shown
function useArticlePlace() {
  const { matches } = useLanguageFilter();
  const { articles: all, series } = useArticles();
  const pathname = usePathname();
  const seriesSlug = pathname.match(/^\/articles\/series\/([^/]+)/)?.[1];
  const articleSlug = seriesSlug
    ? undefined
    : pathname.match(/^\/articles\/([^/]+)/)?.[1];
  const current = articleSlug
    ? all.find((a) => a.slug.current === articleSlug)
    : undefined;
  const currentSeries = seriesSlug ?? current?.series?.slug.current;
  const home: string | null = currentSeries
    ? "series"
    : current
      ? CATEGORIES.some((c) => c === current.category)
        ? current.category!
        : "az"
      : null;
  // Shown: those in the site's language (unless all are), and always the
  // one we're on
  const articles = all.filter(
    (a) => matches(a.language) || a.slug.current === articleSlug,
  );
  return { articles, series, articleSlug, currentSeries, home };
}

// By title, A–Ö
const az = (a: Article, b: Article) =>
  articleTitle(a.title).localeCompare(articleTitle(b.title), "sv");

// An article's page: the submenu is just the list it's in (its series' parts,
// the interviews, the poems, or all articles A–Ö), open, its own menu under
// it there; below a series' parts "Föregående" and "Nästa" (the parts before
// and after this one); and, 20px below, "Tillbaka till artiklar"
export function ArticleNavSubmenu() {
  const t = useTranslations("Nav");
  const ta = useTranslations("Article");
  const { articles, series, articleSlug, currentSeries, home } =
    useArticlePlace();
  const inSeries = series.find((s) => s.slug.current === currentSeries);
  const list = inSeries
    ? articles
        .filter((a) => a.series?.slug.current === currentSeries)
        .sort(bySeriesPart)
    : home === "az"
      ? articles.filter((a) => !a.series).sort(az)
      : articles.filter((a) => a.category === home).sort(az);
  // The series' parts before and after this one
  const index = inSeries
    ? list.findIndex((a) => a.slug.current === articleSlug)
    : -1;
  const prevPart = index > 0 ? list[index - 1] : undefined;
  const nextPart = index >= 0 ? list[index + 1] : undefined;
  const label = inSeries
    ? articleTitle(inSeries.title)
    : home === "az"
      ? t("articlesAz")
      : t("categoryPlural", { category: home ?? "other" });
  return (
    <div className={`${WRAP} gap-y-5`}>
      {list.length > 0 && (
        <Section
          // Another list: its own state
          key={label}
          label={label}
          href={
            inSeries ? `/articles/series/${inSeries.slug.current}` : undefined
          }
          // A series' parts a scroll box (max-h-60)
          gap={inSeries ? SCROLL_LIST : undefined}
          defaultOpen
        >
          {list.map((a) => (
            <ArticleLink
              key={a.slug.current}
              article={a}
              here={a.slug.current === articleSlug}
              slot
            />
          ))}
        </Section>
      )}
      {(prevPart || nextPart) && (
        <div data-menu-row className="flex items-baseline gap-x-5">
          {prevPart && (
            <Link href={`/articles/${prevPart.slug.current}`} className={PLAIN}>
              {ta("prevInSeries")}
            </Link>
          )}
          {nextPart && (
            <Link href={`/articles/${nextPart.slug.current}`} className={PLAIN}>
              {ta("nextInSeries")}
            </Link>
          )}
        </div>
      )}
      <Link
        href="/articles"
        className={`flex items-baseline gap-x-5 self-start ${PLAIN}`}
      >
        <BackHand />
        {t("backToArticles")}
      </Link>
    </div>
  );
}

export function ArticlesNavSubmenu() {
  const t = useTranslations("Nav");
  const tf = useTranslations("Filter");
  const { articles, series, articleSlug, currentSeries, home } =
    useArticlePlace();
  // The page we're on, deeper in: a series, or an article (in a series, a
  // category, or neither: then in "Artiklar (A–Ö)"); its path in the menu
  // opens on arriving (reveal: the path)
  const pathname = usePathname();
  const router = useRouter();
  const {
    open: searchOpen,
    setOpen: setSearchOpen,
    filters,
    setFilters,
  } = useArticleSearch();
  // Filtering the grid by an author (again: not): on the articles page
  // (deeper in: taken there)
  const toggleAuthor = (name: string) => {
    setFilters((f) => ({
      ...f,
      author: f.author === name ? undefined : name,
    }));
    if (pathname !== "/articles") router.push("/articles");
  };
  const revealIf = (on: boolean) => (on ? pathname : false);
  // The authors of the articles shown, once each, A–Ö
  const authors = [
    ...new Map(
      articles.flatMap((a) =>
        a.author?.slug?.current ? [[a.author.slug.current, a.author]] : [],
      ),
    ).values(),
  ].sort((a, b) => a.name.localeCompare(b.name, "sv"));
  return (
    <div className={WRAP}>
      {/* The series, the categories (Intervju, Dikt), all the articles
          A–Ö, the authors (each filtering the grid) and "Sök"; one list
          open at a time */}
      <OneOpen>
        {/* Serier: each series, its parts under its own "+" */}
        {series.length > 0 && (
          <li>
            <Section
              label={t("series")}
              // Holding the page we're on: not a scroll box (its levels
              // open in full)
              gap={home === "series" ? undefined : SCROLL_LIST}
              reveal={revealIf(home === "series")}
            >
              {series.map((s) => {
                const parts = articles
                  .filter((a) => a.series?.slug.current === s.slug.current)
                  .sort(bySeriesPart);
                if (!parts.length) return null;
                return (
                  <li key={s._id}>
                    <Section
                      label={articleTitle(s.title)}
                      href={`/articles/series/${s.slug.current}`}
                      reveal={revealIf(s.slug.current === currentSeries)}
                      // Its parts a scroll box (max-h-60), an article's
                      // own menu below it in there too
                      gap={SCROLL_LIST}
                    >
                      {parts.map((a) => (
                        <ArticleLink
                          key={a.slug.current}
                          article={a}
                          here={a.slug.current === articleSlug}
                          slot
                        />
                      ))}
                    </Section>
                  </li>
                );
              })}
            </Section>
          </li>
        )}
        {/* The categories: Intervju, Dikt */}
        {CATEGORIES.map((category) => {
          const list = articles.filter((a) => a.category === category).sort(az);
          if (!list.length) return null;
          return (
            <li key={category}>
              <Section
                label={t("categoryPlural", { category })}
                gap={home === category ? undefined : SCROLL_LIST}
                reveal={revealIf(home === category)}
              >
                {list.map((a) => (
                  <ArticleLink
                    key={a.slug.current}
                    article={a}
                    here={a.slug.current === articleSlug}
                    slot={home === category}
                  />
                ))}
              </Section>
            </li>
          );
        })}
        {/* Artiklar (A–Ö) (not the series' parts) */}
        <li>
          <Section
            label={t("articlesAz")}
            gap={home === "az" ? undefined : SCROLL_LIST}
            reveal={revealIf(home === "az")}
          >
            {articles
              .filter((a) => !a.series)
              .sort(az)
              .map((a) => (
                <ArticleLink
                  key={a.slug.current}
                  article={a}
                  here={a.slug.current === articleSlug}
                  slot={home === "az"}
                />
              ))}
          </Section>
        </li>
        <li>
          <Section label={tf("authors")} gap={SCROLL_LIST}>
            {authors.map((author) => {
              const on = filters.author === author.name;
              return (
                <li key={author.slug.current}>
                  <button
                    type="button"
                    aria-pressed={on}
                    onClick={() => toggleAuthor(author.name)}
                    className={`cursor-pointer text-left transition-[margin,opacity] hover:ml-2 text-2 ${on ? "" : FADED}`}
                  >
                    {author.name}
                  </button>
                </li>
              );
            })}
          </Section>
        </li>
        {/* Which languages' issues and articles show, above "Sök" */}
        <LanguageFilter />
        {/* "Sök", last */}
        <li>
          <SearchButton
            open={searchOpen}
            onToggle={() => {
              // Deeper in: to the articles page, its search open
              if (pathname !== "/articles") {
                setSearchOpen(true);
                router.push("/articles");
              } else setSearchOpen(!searchOpen);
            }}
          />
        </li>
      </OneOpen>
      {/* On a series' page, 20px below: back to the articles, as on an
          article's */}
      {pathname.startsWith("/articles/series/") && (
        <Link
          href="/articles"
          data-menu-row
          className={`mt-5 flex items-baseline gap-x-5 self-start ${PLAIN}`}
        >
          <BackHand />
          {t("backToArticles")}
        </Link>
      )}
    </div>
  );
}

// A subscription plan, as listed in the menu
export type NavPlan = { _id: string; title: string };

// The subscribe page's: "Prenumerationer", its plans, each scrolled to
export function SubscribeSubmenu({
  plans,
  onJump,
}: {
  plans: NavPlan[];
  // Called on a click (the mobile menu closes)
  onJump?: () => void;
}) {
  const t = useTranslations("Checkout");
  const jump = (id: string) => {
    onJump?.();
    document
      .getElementById(id)
      ?.scrollIntoView({ behavior: "smooth", block: "start" });
  };
  if (!plans.length) return null;
  return (
    <div className={WRAP}>
      <Section label={t("plansTitle")} defaultOpen>
        {plans.map((plan) => (
          <li key={plan._id}>
            <button
              type="button"
              onClick={() => jump(`plan-${plan._id}`)}
              className={`${LINK} cursor-pointer text-left text-2`}
            >
              {plan.title}
            </button>
          </li>
        ))}
      </Section>
    </div>
  );
}
