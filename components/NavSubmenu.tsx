"use client";

import { createContext, useContext, useEffect, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { useLocale, useTranslations } from "next-intl";
import { Link, usePathname, useRouter } from "@/i18n/navigation";
import { useIssues } from "@/lib/contexts/IssuesContext";
import {
  bySeriesPart,
  useArticles,
  type Article,
} from "@/lib/contexts/ArticlesContext";
import { issueNumberLabel, issueTitle } from "@/lib/issueTitle";
import { articleTitle } from "@/lib/articleTitle";
import { useLanguageFilter } from "@/lib/languageFilter";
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
// grids below wide (their first column is left free for it); text-2 (its
// first and second levels: Filter, Alla nummer…), the third (the lists'
// items, the series' names) text-1. Indented 20px under its link (its lists
// another 20px each). Not a scroll
// container itself: its long lists are (SCROLL_LIST)
// A scroll container's top and bottom edges: the background fading to
// transparent (the dark menu's on mobile, the page's on desktop), staying put (sticky) while its
// contents scroll under them; clicks pass through. Both over the rows
// (no space of their own): 8px at the top, 16px at the bottom
export const EDGE_FADE =
  "before:sticky before:top-0 before:z-10 before:block before:-mb-2 before:h-2 before:shrink-0 before:pointer-events-none before:bg-linear-to-b before:from-foreground lg:before:from-background before:to-transparent after:sticky after:bottom-0 after:z-10 after:block after:-mt-4 after:h-4 after:shrink-0 after:pointer-events-none after:bg-linear-to-t after:from-foreground lg:after:from-background after:to-transparent";

const SCROLL_LIST = `my-2.5 lg:bg-background max-h-60 overflow-y-auto scrollbar-none ${EDGE_FADE}`;

// The first submenu (under Tidskriften / Artiklar): 10px above and below
// No swashes on its italics (the site's italics have them: globals.css)
const WRAP =
  "flex flex-col py-2.5 pl-5 lg:bg-background w-full lg:w-full whitespace-normal font-baskervilleNeoText text-2 normal-case tracking-normal [font-feature-settings:normal] [&_*]:[font-feature-settings:normal]";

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

// How many Sections deep we are (0: none around)
const Depth = createContext(0);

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
  const depth = useContext(Depth) + 1;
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
        <Depth.Provider value={depth}>
          {/* The third submenu down (a Section's list inside another's:
              Alla nummer's, Medverkande's, Serier's…): at most 15rem
              wide */}
          <Fold open={open} gap={gap} className={depth >= 2 ? "max-w-60" : ""}>
            {children}
          </Fold>
        </Depth.Provider>
      </Accordion.Provider>
    </div>
  );
}

// An article in a list: its title, to it; faded, unless it's the page
// we're on (italic). There, with `slot`: the article's own menu below it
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
  return (
    <li>
      <Link
        href={`/articles/${article.slug.current}`}
        aria-current={here ? "page" : undefined}
        className={`${LINK} text-1  ${here ? "" : FADED}`}
      >
        {articleTitle(article.title)}
      </Link>
      {here && slot && (
        <NavSubmenuSlot className="pl-5 w-full whitespace-normal" />
      )}
    </li>
  );
}

// One of the language choices: a bordered box, filled (bg-primary) when
// chosen; its text faded when not
function LanguageOption({
  on,
  onChoose,
  children,
}: {
  on: boolean;
  onChoose: () => void;
  children: React.ReactNode;
}) {
  return (
    <label className="flex cursor-pointer items-baseline gap-x-2">
      <input
        type="radio"
        name="language-filter"
        checked={on}
        onChange={onChoose}
        className="size-3 shrink-0 translate-y-px cursor-pointer appearance-none border border-current bg-transparent checked:bg-primary"
      />
      <span className={on ? undefined : FADED}>{children}</span>
    </label>
  );
}

// The vertical menu, below the pages: the site's language ("sv / en": the
// current one at full strength, the other faded, the same page in it),
// then "Språkinställningar +": which issues and articles show, in every
// language or only the site's
export function LanguageSettings() {
  const t = useTranslations("Nav");
  const tf = useTranslations("Filter");
  const locale = useLocale();
  const pathname = usePathname();
  const { showAll, setShowAll } = useLanguageFilter();
  return (
    <div className="flex flex-col w-full lg:w-full whitespace-normal font-baskervilleNeoText text-1 normal-case tracking-normal">
      {/* "SV / EN" (capitals), above the settings */}
      <div className="flex items-baseline gap-x-1 uppercase">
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
      <Section label={t("submenuSettings")}>
        <li>
          <LanguageOption on={showAll} onChoose={() => setShowAll(true)}>
            {tf("allLanguagesOption")}
          </LanguageOption>
        </li>
        <li>
          <LanguageOption on={!showAll} onChoose={() => setShowAll(false)}>
            {tf("myLanguageOption")}
          </LanguageOption>
        </li>
      </Section>
    </div>
  );
}

// "Sök": opens the search above the grid (and closes it, emptied);
// italic on hover and while open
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
      className={`${className} cursor-pointer text-left ${PLAIN} ${open ? "italic" : ""}`}
    >
      {t("search")}
    </button>
  );
}

export function ShopSubmenu() {
  const t = useTranslations("Nav");
  const { matches } = useLanguageFilter();
  // An issue's page (deeper in): its path opens on arriving (Filter →
  // Alla nummer, the issue italic); filtering or searching from there goes
  // back to the shop
  const pathname = usePathname();
  const router = useRouter();
  const issueSlug = pathname.match(/^\/shop\/([^/]+)/)?.[1];
  const revealIf = (on: boolean) => (on ? pathname : false);
  const toShop = () => {
    if (pathname !== "/") router.push("/");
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
      {/* Filter: Alla nummer, Medverkande (each name narrowing the grid
          to their issues, several at once; chosen ones italic, the rest
          faded) and "Sök" */}
      <Section
        label={tf("filterButton")}
        defaultOpen
        accordion
        // No padding above or below its lists
        gap="py-0"
        reveal={revealIf(issueSlug != null)}
      >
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
            {sorted.map((issue) => {
              const here = issue.slug.current === issueSlug;
              return (
                <li key={issue._id}>
                  <Link
                    href={`/shop/${issue.slug.current}`}
                    aria-current={here ? "page" : undefined}
                    // Small capitals (number and title), so text-2 (small
                    // capitals read smaller), 20px lines as the other lists
                    className={`${LINK} ${here ? "" : FADED} text-2/5 [font-variant-caps:all-small-caps]`}
                  >
                    {issueNumberLabel(issue)} {issueTitle(issue.title)}
                  </Link>
                </li>
              );
            })}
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
                    className={`cursor-pointer text-left transition-[margin,opacity] hover:ml-2 text-1/5 ${on ? "italic" : FADED}`}
                  >
                    {name}
                  </button>
                </li>
              );
            })}
          </Section>
        </li>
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
      </Section>
    </div>
  );
}

const CATEGORIES = ["interview", "poem"] as const;

export function ArticlesNavSubmenu() {
  const t = useTranslations("Nav");
  const tf = useTranslations("Filter");
  const { matches } = useLanguageFilter();
  const { articles: all, series } = useArticles();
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
  const revealIf = (on: boolean) => (on ? pathname : false);
  // Shown: those in the site's language (unless all are), and always the
  // one we're on
  const articles = all.filter(
    (a) => matches(a.language) || a.slug.current === articleSlug,
  );
  // The authors of the articles shown, once each, A–Ö
  const authors = [
    ...new Map(
      articles.flatMap((a) =>
        a.author?.slug?.current ? [[a.author.slug.current, a.author]] : [],
      ),
    ).values(),
  ].sort((a, b) => a.name.localeCompare(b.name, "sv"));
  const az = (a: Article, b: Article) =>
    articleTitle(a.title).localeCompare(articleTitle(b.title), "sv");
  return (
    <div className={WRAP}>
      {/* Filter: the series, the categories (Intervju, Dikt), all the
          articles A–Ö, the authors (each filtering the grid) and "Sök",
          under it, 20px in; open to begin with, "−" closing it; one list
          open at a time */}
      <Section
        label={tf("filterButton")}
        defaultOpen
        accordion
        // No padding above or below its lists
        gap="py-0"
        reveal={revealIf(home !== null)}
      >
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
                      // The third level: text-1, as the lists' items
                      headingClassName="text-1/5"
                      reveal={revealIf(s.slug.current === currentSeries)}
                      // On its page: its parts a scroll box (an article's
                      // page: in full, its own menu below the article)
                      gap={
                        s.slug.current === seriesSlug ? SCROLL_LIST : undefined
                      }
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
                    className={`cursor-pointer text-left transition-[margin,opacity] hover:ml-2 text-1/5 ${on ? "italic" : FADED}`}
                  >
                    {author.name}
                  </button>
                </li>
              );
            })}
          </Section>
        </li>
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
      </Section>
    </div>
  );
}
