"use client";

import { useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { useLocale, useTranslations } from "next-intl";
import { Link, usePathname } from "@/i18n/navigation";
import { useIssues } from "@/lib/contexts/IssuesContext";
import {
  bySeriesPart,
  useArticles,
  type Article,
} from "@/lib/contexts/ArticlesContext";
import { issueNumberLabel, issueTitle } from "@/lib/issueTitle";
import { articleTitle } from "@/lib/articleTitle";
import { useLanguageFilter } from "@/lib/languageFilter";
import { useArticleSearch } from "@/lib/articleSearch";
import { contributorsOf, useShopFilter } from "@/lib/shopFilter";
import { FADED, FOLD, Heading, LINK } from "./ArticlesSubmenu";

// The desktop nav's submenu, below the current page's link: on the home
// page all the issues, on the articles page the series, the categories and
// all the articles; each list collapsible ("+" / "−"). One column of the
// grids below wide (their first column is left free for it). Not a scroll
// container itself: its long lists are (SCROLL_LIST)
// A long list (the names, the issues, the articles…): a scroll container
// on desktop, at most 240px (10 rows) tall, 8px below it; the submenu and
// "Filter" around it grow with it
const SCROLL_LIST = "pb-2 lg:max-h-60 lg:overflow-y-auto scrollbar-none";

const WRAP =
  "flex flex-col mb-2 pl-5 w-full lg:w-[calc((100vw-200px)/4)] whitespace-normal font-baskervilleNeoText text-1 normal-case tracking-normal";

function Fold({
  open,
  children,
  gap = "pb-2",
}: {
  open: boolean;
  children: React.ReactNode;
  // Extra classes for its list (no gap: each row 24px tall); 8px below it
  // (pb: inside the fold, so it folds away too) unless set
  gap?: string;
}) {
  return (
    <AnimatePresence initial={false}>
      {open && (
        <motion.div key="fold" {...FOLD} className="overflow-hidden">
          <ul className={`flex flex-col ${gap} pl-5 list-none`}>{children}</ul>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

// A heading with its list, closed to begin with (unless defaultOpen)
function Section({
  label,
  href,
  children,
  defaultOpen = false,
  gap,
}: {
  label: string;
  href?: string;
  children: React.ReactNode;
  defaultOpen?: boolean;
  gap?: string;
}) {
  const [open, setOpen] = useState(defaultOpen);
  return (
    <div>
      <Heading
        label={label}
        href={href}
        open={open}
        onToggle={() => setOpen((o) => !o)}
      />
      <Fold open={open} gap={gap}>
        {children}
      </Fold>
    </div>
  );
}

function ArticleLink({ article }: { article: Article }) {
  return (
    <li>
      <Link
        href={`/articles/${article.slug.current}`}
        className={`${LINK} ${FADED}`}
      >
        {articleTitle(article.title)}
      </Link>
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
    <div className="flex flex-col w-full lg:w-[calc((100vw-200px)/4)] whitespace-normal font-baskervilleNeoText text-1 normal-case tracking-normal">
      {/* "sv / en", above the settings */}
      <div className="flex items-baseline gap-x-1">
        {(["sv", "en"] as const).map((l, i) => (
          <span key={l} className="flex items-baseline gap-x-1">
            {i > 0 && <span aria-hidden>/</span>}
            {l === locale ? (
              <span aria-current="true">{l}</span>
            ) : (
              <Link href={pathname} locale={l} className={`${LINK} ${FADED}`}>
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
      className={`${className} cursor-pointer text-left hover:italic ${open ? "italic" : ""}`}
    >
      {t("search")}
    </button>
  );
}

export function ShopSubmenu() {
  const t = useTranslations("Nav");
  const { matches } = useLanguageFilter();
  const issues = useIssues().filter((i) => matches(i.language));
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
      {/* Filter: Medverkande (each name narrowing the grid to their
          issues, several at once; chosen ones italic, the rest faded),
          Alla nummer and "Sök" */}
      <Section label={tf("filterButton")} defaultOpen gap="pb-5">
        <li>
          <Section label={tf("contributors")} gap={SCROLL_LIST}>
            {contributors.map((name) => {
              const on = chosen.includes(name);
              return (
                <li key={name}>
                  <button
                    type="button"
                    aria-pressed={on}
                    onClick={() => toggleContributor(name)}
                    className={`cursor-pointer text-left hover:italic ${on ? "italic" : FADED}`}
                  >
                    {name}
                  </button>
                </li>
              );
            })}
          </Section>
        </li>
        {/* Alla nummer, newest first, each to its page */}
        <li>
          <Section label={t("allIssues")} gap={SCROLL_LIST}>
            {sorted.map((issue) => (
              <li key={issue._id}>
                <Link
                  href={`/shop/${issue.slug.current}`}
                  className={`${LINK} ${FADED}`}
                >
                  {issueNumberLabel(issue)} {issueTitle(issue.title)}
                </Link>
              </li>
            ))}
          </Section>
        </li>
        {/* "Sök", last */}
        <li>
          <SearchButton
            open={searchOpen}
            onToggle={() => setSearchOpen(!searchOpen)}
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
  const { open: searchOpen, setOpen: setSearchOpen } = useArticleSearch();
  const { articles: all, series } = useArticles();
  const articles = all.filter((a) => matches(a.language));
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
      {/* Filter: the series, the categories (Intervju, Dikt), the
          authors, all the articles A–Ö and "Sök", under it, 20px in; open
          to begin with, "−" closing it */}
      <Section
        label={tf("filterButton")}
        defaultOpen
        // 20px below its list (pb: inside the fold, so it folds away too)
        gap="pb-5"
      >
        {/* Serier: each series, its parts under its own "+" */}
        {series.length > 0 && (
          <li>
            <Section label={t("series")} gap={SCROLL_LIST}>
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
                    >
                      {parts.map((a) => (
                        <ArticleLink key={a.slug.current} article={a} />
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
                label={tf("categoryName", { category })}
                gap={SCROLL_LIST}
              >
                {list.map((a) => (
                  <ArticleLink key={a.slug.current} article={a} />
                ))}
              </Section>
            </li>
          );
        })}
        {/* Författare, A–Ö: each to their page */}
        <li>
          <Section label={tf("authors")} gap={SCROLL_LIST}>
            {authors.map((author) => (
              <li key={author.slug.current}>
                <Link
                  href={`/authors/${author.slug.current}`}
                  className={`${LINK} ${FADED}`}
                >
                  {author.name}
                </Link>
              </li>
            ))}
          </Section>
        </li>
        {/* Artiklar (A–Ö) (not the series' parts) */}
        <li>
          <Section label={t("articlesAz")} gap={SCROLL_LIST}>
            {articles
              .filter((a) => !a.series)
              .sort(az)
              .map((a) => (
                <ArticleLink key={a.slug.current} article={a} />
              ))}
          </Section>
        </li>
        {/* "Sök", last */}
        <li>
          <SearchButton
            open={searchOpen}
            onToggle={() => setSearchOpen(!searchOpen)}
          />
        </li>
      </Section>
    </div>
  );
}
