"use client";

import { useEffect, useRef } from "react";
import { motion } from "framer-motion";
import { useLocale, useTranslations } from "next-intl";
import GridHero from "@/components/GridHero";
import OverlayTitle from "@/components/OverlayTitle";
import { articleTitle } from "@/lib/articleTitle";
import { bySeriesPart, useArticles } from "@/lib/contexts/ArticlesContext";
import { ScrollContainerContext } from "@/lib/ScrollContainerContext";
import SanityPortableText, {
  TEXT_COLUMNS,
} from "@/components/SanityPortableText";
import { Link } from "@/i18n/navigation";
import { ArticlesMenu, ColophonText } from "@/components/ArticlesSubmenu";
import { collectFootnotes } from "@/lib/footnotes";

// The body text's colours while focus is on (ArticleNavbar's toggle:
// html[data-focus]): dark (neutral-800) from the reading line (FOCUS_SHARE:
// the middle of the screen) down to the bottom of the screen, falling
// off above
// it: the line just above lighter (neutral-600), the one above that
// lighter still (neutral-500), everything higher up light grey
// (neutral-400). A paragraph with none of its lines dark (data-reading
// unset: all above the reading line) is also a little blurred. The colour is a gradient clipped to the text, its steps
// placed from --line-c (the top of the first line at or below the reading
// line, in the paragraph's own box, set by useReaderFocus) and --line-h
// (the paragraph's line height); a paragraph without them (well above the
// reading line) is grey throughout. Links' underlines grey (otherwise
// transparent, like the text). Unlayered, so it wins over the paragraphs'
// own colour classes; added from here rather than globals.css so it's
// always served along with the reader
const FOCUS_RULE = `html[data-focus] [data-reader-focus] .pStyle {
  --c: var(--line-c, 99999px);
  --h: var(--line-h, 0px);
  color: transparent;
  background-image: linear-gradient(
    to bottom,
    var(--color-neutral-400) calc(var(--c) - 2 * var(--h)),
    var(--color-neutral-500) calc(var(--c) - 2 * var(--h)),
    var(--color-neutral-500) calc(var(--c) - var(--h)),
    var(--color-neutral-600) calc(var(--c) - var(--h)),
    var(--color-neutral-600) var(--c),
    var(--color-neutral-800) var(--c)
  );
  -webkit-background-clip: text;
  background-clip: text;
}
html[data-focus] [data-reader-focus] .pStyle a {
  text-decoration-color: var(--color-neutral-400);
}
html[data-focus] [data-reader-focus] .pStyle:not([data-reading]) {
  filter: blur(1.5px);
}
[data-reader-focus] .pStyle {
  transition: filter 0.3s ease;
}`;

// How far up from the bottom of the screen the dark area reaches (the
// reading line), as a share of the screen's height: the text dark from
// there to the bottom (half: the bottom 50vh)
const FOCUS_SHARE = 0.5;

// While scrolling, marks where the reading line (FOCUS_SHARE) falls in the body
// text (.pStyle): on each paragraph on screen from two lines above it
// down, --line-c (the top of its first line at or below the reading line,
// counted in its own lines; above its top when the whole paragraph is
// below, so it's all dark) and --line-h (its line height), which
// FOCUS_RULE turns into the dark area and its falloff. Paragraphs higher
// up, or off the screen, lose them (grey throughout)
function useReaderFocus(body: React.RefObject<HTMLElement | null>) {
  useEffect(() => {
    const style = document.createElement("style");
    style.textContent = FOCUS_RULE;
    document.head.appendChild(style);
    const marked = new Set<HTMLElement>();
    const clear = (p: HTMLElement) => {
      p.style.removeProperty("--line-c");
      p.style.removeProperty("--line-h");
      p.removeAttribute("data-reading");
      marked.delete(p);
    };
    let frame = 0;
    const update = () => {
      frame = 0;
      const root = body.current;
      if (!root) return;
      for (const p of root.querySelectorAll<HTMLElement>(".pStyle")) {
        const box = p.getBoundingClientRect();
        // The reading line: FOCUS_SHARE of the screen up from the bottom
        // (the middle)
        const line = window.innerHeight * (1 - FOCUS_SHARE);
        // Off the screen, or well above the reading line (more than any
        // falloff): grey, no lookup needed
        if (box.top > window.innerHeight || box.bottom < line - 100) {
          if (marked.has(p)) clear(p);
          continue;
        }
        const lh = parseFloat(getComputedStyle(p).lineHeight) || 24;
        // This paragraph's first line at or below the reading line (ceil:
        // a line crossing it counts as below)
        const c = Math.ceil((line - box.top) / lh) * lh;
        p.style.setProperty("--line-c", `${c}px`);
        p.style.setProperty("--line-h", `${lh}px`);
        // Any of its lines dark (at or below the reading line): sharp;
        // otherwise blurred
        p.toggleAttribute("data-reading", c < box.height);
        marked.add(p);
      }
    };
    // At most once a frame
    const schedule = () => {
      if (!frame) frame = requestAnimationFrame(update);
    };
    schedule();
    // Any scrolling (the page's, or a box's when the article opens over
    // another page): scroll events don't bubble, so caught on the way down
    document.addEventListener("scroll", schedule, {
      passive: true,
      capture: true,
    });
    window.addEventListener("resize", schedule);
    return () => {
      cancelAnimationFrame(frame);
      document.removeEventListener("scroll", schedule, { capture: true });
      window.removeEventListener("resize", schedule);
      for (const p of [...marked]) clear(p);
      style.remove();
    };
  }, [body]);
}
import ColumnNumbers from "@/components/ColumnNumbers";

// The text in another language (Sanity: "Other language versions")
export type ArticleVersion = {
  _key: string;
  language?: string;
  otherLanguage?: string;
  label?: string;
  body?: any[];
};

// "sv" / "en" as the lang attribute (hyphenation, screen readers); another
// language has none
const langAttr = (language?: string) =>
  language === "sv" || language === "en" ? language : undefined;

// A language version's heading (its label or language's name), a key: in
// the menu's "Innehåll", jumping here
function VersionHeading({ id, label }: { id: string; label: string }) {
  return (
    <div className={TEXT_COLUMNS}>
      <h2
        id={id}
        data-section="key"
        data-key-name={label}
        className="scroll-mt-10 pb-6 font-baskervilleNeoText text-1 italic"
      >
        {label}
      </h2>
    </div>
  );
}

type ArticleReaderProps = {
  slug: string;
  title: string;
  subtitle?: string;
  body?: any[];
  author?: {
    name: string;
    slug: { current: string };
    image?: { asset: any; alt?: string };
  };
  issue?: { title: string; issueNumber: number; slug: { current: string } };
  series?: {
    title: string;
    slug: { current: string };
    coverImage?: { asset: any; alt?: string };
  };
  coverImage?: { asset: any; alt?: string };
  category?: string;
  publishedAt?: string;
  // Credits and notes (Portable Text), shown in the menu under "Kolofon"
  colophon?: any[];
  colophonLanguage?: string;
  // The colophon in other languages: the one in the site's language shown
  colophonVersions?: ArticleVersion[] | null;
  // The main text's language, and the text in other languages
  language?: string;
  otherLanguage?: string;
  versions?: ArticleVersion[] | null;
};

export default function ArticleReader({
  slug,
  title,
  subtitle,
  body,
  author,
  issue,
  series,
  coverImage,
  category,
  colophon,
  colophonLanguage,
  colophonVersions,
  language,
  otherLanguage,
  versions: versionsProp,
}: ArticleReaderProps) {
  const scrollRef = useRef<HTMLDivElement>(null);
  const bodyRef = useRef<HTMLDivElement>(null);
  // The line in the middle of the screen dark, the rest light grey
  useReaderFocus(bodyRef);
  const t = useTranslations("Article");
  // A version's heading: its label, else its language's name
  const versionLabel = (v: Omit<ArticleVersion, "_key" | "body">) =>
    v.label ||
    (v.language === "other" && v.otherLanguage) ||
    t("languageName", { language: v.language ?? "sv" });
  // (null from Sanity when there are none)
  const versions = versionsProp ?? [];
  // The colophon shown: the one in the site's language (sv / en), else the
  // main one, else the first there is
  const locale = useLocale();
  const colophons = [
    { language: colophonLanguage ?? "sv", body: colophon },
    ...(colophonVersions ?? []),
  ].filter((c) => c.body?.length);
  const shownColophon =
    colophons.find((c) => c.language === locale) ?? colophons[0];
  // A poem ("Dikt"): its colophon after the text, not in the menu
  const isPoem = category === "poem";
  const withVersions = versions.some((v) => v.body?.length);
  const tFilter = useTranslations("Filter");
  // Its place in its series, oldest first ("Del 1/3"): none outside one
  const { articles } = useArticles();
  const inSeries = series
    ? articles
        .filter((a) => a.series?.slug.current === series.slug.current)
        .sort(bySeriesPart)
    : [];
  const index = inSeries.findIndex((a) => a.slug.current === slug);
  const part =
    index >= 0 ? { n: index + 1, total: inSeries.length } : undefined;
  // The parts before and after it (oldest first)
  const prevPart = index > 0 ? inSeries[index - 1] : undefined;
  const nextPart = index >= 0 ? inSeries[index + 1] : undefined;

  // At most 75 characters per line: the body text's average character
  // width, in its own font (its rendered width over its .length, plus the
  // letter spacing), times 75, set as --measure on the body; the text
  // columns are no wider than that. Measured again when the window
  // resizes (the font size changes on desktop) and once the fonts load
  useEffect(() => {
    const body = bodyRef.current;
    if (!body) return;
    const canvas = document.createElement("canvas");
    const ctx = canvas.getContext("2d");
    const measure = () => {
      const paragraphs = Array.from(body.querySelectorAll("p"));
      const text = paragraphs.map((p) => p.textContent ?? "").join(" ");
      if (!ctx || paragraphs.length === 0 || text.length === 0) return;
      const style = getComputedStyle(paragraphs[0]);
      ctx.font = `${style.fontStyle} ${style.fontWeight} ${style.fontSize} ${style.fontFamily}`;
      const spacing = parseFloat(style.letterSpacing) || 0;
      const perChar = ctx.measureText(text).width / text.length + spacing;
      body.style.setProperty("--measure", `${Math.floor(perChar * 75)}px`);
    };
    measure();
    document.fonts?.ready.then(measure);
    window.addEventListener("resize", measure);
    return () => window.removeEventListener("resize", measure);
  }, [body]);

  return (
    <>
      {/* Series and title (mobile) and close at the top; settings, the
          reading progress and the queue at the bottom */}
      {/* The reader's own bar (ArticleNavbar: the trail, close, focus,
          the bottom bar) is off for now; the site's navbar shows instead:
          <ArticleNavbar … /> */}
      {/* "fokus:" bottom left (the reading focus on / off) is off for now,
          and with it the focus itself (it's on only while the toggle
          marks the page, html[data-focus]): <FocusToggle /> from
          @/components/FocusToggle */}
      {/* "Stäng": back to the articles, fixed top right (20px in). Mobile
          only: on desktop the navbar shows (its "Korg" sits there) */}
      <Link
        href="/articles"
        className="fixed top-5 right-5 z-80 font-baskervilleNeoText text-1 underline-offset-4 hover:underline lg:hidden"
      >
        {tFilter("close")}
      </Link>
      <motion.div
        ref={scrollRef}
        className="relative w-full bg-background"
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ duration: 0.4 }}
      >
        {/* The article's title, large and pink, over the page's first
            screen and the menu, there at once; screen readers skip it
            (the hero has the title) */}
        <OverlayTitle key={slug} aria-hidden overMenu>
          {title}
        </OverlayTitle>

        {/* Column numbers along the top (desktop) */}

        <ScrollContainerContext.Provider value={scrollRef}>
          {/* Desktop: the article's submenu, in the nav's vertical menu
              under "Artiklar" */}
          <ArticlesMenu
            pathname={`/articles/${slug}`}
            // A poem's colophon: at the end of the page instead
            colophon={isPoem ? undefined : shownColophon?.body}
            colophonLang={langAttr(shownColophon?.language)}
            footnotes={collectFootnotes(body)}
            // An interview or a poem: its title, subtitle and author, and
            // its keys (found on the page)
            interview={
              category === "interview" || category === "poem"
                ? { title, subtitle, author }
                : undefined
            }
          />
          <article className="flex flex-col pb-32">
            {/* The hero, on the 12 columns (GridHero): the image, the
                series, the title and the author */}
            {/* In the middle of the screen, pinned for the first whole
                screen of scrolling (the empty box after it), the large
                title passing over it; then it scrolls away, the text after
                it */}
            <div>
              <div className="sticky top-0 flex min-h-dvh flex-col justify-center">
                <GridHero
                  // The series, the title and the author together
                  stacked
                  // Desktop: on the top bar's 12 columns (its padding and
                  // 12px gaps); the cover in cols 6–7, the series, title and
                  // author centred under it (20px down), all text-2.
                  // Mobile: the cover in cols 2–3 of 4, the rest centred
                  // under it
                  className="h-auto! overflow-visible!"
                  gridClassName="py-0! lg:gap-x-3! lg:gap-y-5! lg:pr-5! lg:grid-rows-[auto_auto]!"
                  imageAt="max-lg:col-start-2! lg:col-[6/span_2]! lg:row-start-1! lg:row-span-1!"
                  titleCellAt="lg:col-start-4 lg:col-span-6 lg:row-start-2 lg:self-start text-left items-start"
                  titleClassName="text-2"
                  tagClassName="text-2"
                  bylineClassName="text-2"
                  tag={
                    series ? (
                      // The series, then ":" (not part of the link)
                      <>
                        <Link
                          href={`/articles/series/${series.slug.current}`}
                          className="underline-offset-4 hover:underline"
                        >
                          {series.title}
                        </Link>
                        :
                      </>
                    ) : undefined
                  }
                  title={
                    <>
                      {title}
                      {subtitle && (
                        <>
                          {" — "}
                          <span className="italic">{subtitle}</span>
                        </>
                      )}
                    </>
                  }
                  byline={
                    author && (
                      <Link
                        href={`/authors/${author.slug.current}`}
                        className="underline-offset-4 hover:underline"
                      >
                        {author.name}
                      </Link>
                    )
                  }
                  image={coverImage}
                  alt={title}
                />
              </div>
              <div aria-hidden className="h-dvh" />
            </div>

            {/* Body text left-aligned and hyphenated (in the page's
                language), set on the normal paragraphs themselves
                ([&_.pStyle]:) */}
            <div
              ref={bodyRef}
              // Text light grey except the line in the middle of the
              // screen, while focus is on (globals.css; useReaderFocus)
              data-reader-focus
              // Full width, 20px in (desktop: 40px left, 20px right, as the
              // top bar's 12 columns): the article layout sets the text's
              // width (columns 4–9 on desktop) and places the images
              // Desktop: the body text 21px (28px lines), about 70
              // characters a line across columns 4–9
              className="px-5 lg:pl-10 lg:pr-5 pt-6 [&_.pStyle]:text-left [&_.pStyle]:hyphens-auto lg:[&_.pStyle]:text-[21px] lg:[&_.pStyle]:leading-[28px]"
            >
              {/* The main text, under its language's name when there are
                  other language versions */}
              <div lang={langAttr(language)}>
                {withVersions && (
                  <VersionHeading
                    id="section-version-main"
                    label={versionLabel({ language, otherLanguage })}
                  />
                )}
                {body && (
                  <SanityPortableText
                    value={body}
                    category={category}
                    articleLayout
                  />
                )}
              </div>
              {/* The same text in other languages, one after another */}
              {versions
                .filter((v) => v.body?.length)
                .map((v) => (
                  <section
                    key={v._key}
                    lang={langAttr(v.language)}
                    className="pt-20"
                  >
                    <VersionHeading
                      id={`section-version-${v._key}`}
                      label={versionLabel(v)}
                    />
                    <SanityPortableText
                      value={v.body}
                      category={category}
                      articleLayout
                    />
                  </section>
                ))}
              {/* A poem: "Kolofon" and its colophon, after the text, 80px
                  down; desktop: cols 4–6 (where the text starts, three
                  columns and two gaps wide), text-2 */}
              {isPoem && shownColophon?.body?.length ? (
                <section
                  lang={langAttr(shownColophon.language)}
                  className={`w-full mx-auto lg:mr-0 lg:ml-[calc((100%-132px)/4+36px)] lg:w-[calc((100%-132px)/4+24px)] pt-20 flex flex-col gap-y-3 font-baskervilleNeoText text-2`}
                >
                  <h2>{t("colophonTitle")}</h2>
                  <ColophonText value={shownColophon.body} />
                </section>
              ) : null}
            </div>
          </article>
          {/* Mobile, after the text: its series (in the hero on desktop),
              on four columns: its part ("2  /14", col 1) and "Föregående"
              / "Nästa" (cols 2–4); every part's title below (cols 2–4),
              this one at full strength, the rest faded */}
          {part && (
            <section className="grid grid-cols-4 gap-x-3 gap-y-10 px-5 pt-12 font-baskervilleNeoText text-1 lg:hidden">
              <span
                aria-label={t("part", { n: part.n, total: part.total })}
                className="col-start-1 inline-flex items-baseline gap-x-2"
              >
                <span>{part.n}</span>
                <span className="text-neutral-300">/{part.total}</span>
              </span>
              <span className="col-start-2 col-span-3 flex items-baseline gap-x-3">
                {prevPart && (
                  <Link
                    href={`/articles/${prevPart.slug.current}`}
                    className="underline-offset-4 hover:underline"
                  >
                    {t("prevInSeries")}
                  </Link>
                )}
                {nextPart && (
                  <Link
                    href={`/articles/${nextPart.slug.current}`}
                    className="underline-offset-4 hover:underline"
                  >
                    {t("nextInSeries")}
                  </Link>
                )}
              </span>
              <ul className="col-start-2 col-span-3 flex flex-col list-none">
                {inSeries.map((a) => {
                  const current = a.slug.current === slug;
                  return (
                    <li key={a._id}>
                      <Link
                        href={`/articles/${a.slug.current}`}
                        aria-current={current ? "page" : undefined}
                        className={`underline-offset-4 hover:underline transition-opacity ${current ? "" : "opacity-50 hover:opacity-100"}`}
                      >
                        {articleTitle(a.title)}
                      </Link>
                    </li>
                  );
                })}
              </ul>
            </section>
          )}
        </ScrollContainerContext.Provider>
      </motion.div>
    </>
  );
}
