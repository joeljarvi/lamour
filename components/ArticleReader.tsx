"use client";

import { useEffect, useRef } from "react";
import { motion } from "framer-motion";
import { useTranslations } from "next-intl";
import GridHero from "@/components/GridHero";
import { articleTitle } from "@/lib/articleTitle";
import { bySeriesPart, useArticles } from "@/lib/contexts/ArticlesContext";
import { ScrollContainerContext } from "@/lib/ScrollContainerContext";
import SanityPortableText from "@/components/SanityPortableText";
import ArticleFooter from "@/components/ArticleFooter";
import { Link } from "@/i18n/navigation";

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
}: ArticleReaderProps) {
  const scrollRef = useRef<HTMLDivElement>(null);
  const bodyRef = useRef<HTMLDivElement>(null);
  // The line in the middle of the screen dark, the rest light grey
  useReaderFocus(bodyRef);
  const t = useTranslations("Article");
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
        {/* Column numbers along the top (desktop) */}

        <ScrollContainerContext.Provider value={scrollRef}>
          <article className="flex flex-col pb-32">
            {/* The hero, on the 12 columns (GridHero): "Artiklar" (to the
                articles page), the
                series (or the category), the image, the title; below: the
                part of the series ("Del 1/3"), the author */}
            <GridHero
              // Col 3: the series (or the category), the title, the author,
              // the series' titles
              stacked
              // Desktop, as a series' hero: 40px gaps; the series' parts
              // and the part line bottom left (cols 1–4); the cover from col
              // 6 (rows 2–3); the series, title and author to its right, at
              // its top (cols 9–12); the grid filling the hero
              className="lg:flex lg:flex-col"
              // Desktop: the cover top left (cols 1–2), the series, title
              // and author under it (40px down); the list bottom right
              gridClassName="lg:flex-1 lg:gap-x-10! lg:grid-rows-[auto_1fr]! lg:pt-40!"
              seriesListAt="lg:col-start-1 lg:col-span-4 lg:row-start-1 lg:row-span-full lg:flex! lg:flex-col"
              // The cover in cols 8–9 (not in a series: cols 3–4, the title
              // and author to its right)
              imageAt={`${part ? "lg:col-[8/span_2]!" : "lg:col-[3/span_2]!"} lg:row-start-1! lg:row-span-1!`}
              // In a series, the title and author are in the list's column
              // (`seriesList`); otherwise to the cover's right
              titleCellAt={
                part
                  ? "lg:hidden"
                  : "lg:col-start-5 lg:col-span-3 lg:row-start-1 lg:self-start"
              }
              tag={
                series ? (
                  <Link
                    href={`/articles/series/${series.slug.current}`}
                    className="underline-offset-4 hover:underline"
                  >
                    {series.title}
                  </Link>
                ) : (
                  tFilter("categoryName", { category: category ?? "article" })
                )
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
              // Row 4 (col 3): every part's title, in the series' order, each to the article, this one at full
              // strength and the rest faded (50%); above them, 40px up, its
              // part of it ("Del 2/5") and the previous / next parts
              seriesList={
                part && (
                  // From the cover's top to the hero's bottom: the
                  // breadcrumb at the top, the list, the part line at the
                  // bottom
                  <div className="flex flex-col gap-10 lg:flex-1 lg:justify-between">
                    {/* Two columns (cols 10 and 11; mobile: col 1 and cols
                        2–4): its part, "2  /14"
                        (8px apart, the total light grey); "Föregående" and
                        "Nästa" (each only when there is one), 12px apart */}
                    <div className="order-2 grid grid-cols-4 gap-x-3 items-baseline lg:flex lg:gap-x-5">
                      <span
                        aria-label={t("part", { n: part.n, total: part.total })}
                        className="inline-flex items-baseline gap-x-2"
                      >
                        <span>{part.n}</span>
                        <span className="text-neutral-300">/{part.total}</span>
                      </span>
                      <span className="col-span-3 flex items-baseline gap-x-3 whitespace-nowrap lg:col-span-1">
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
                    </div>
                    {/* At the top: the breadcrumb, the list 40px below */}
                    <div className="order-0 flex flex-col gap-10">
                      {/* Above the list: the series, the title (no gap) and the
                          author, 40px below */}
                      <div className="flex flex-col gap-10">
                        <div className="flex flex-col">
                          {series && (
                            <Link
                              href={`/articles/series/${series.slug.current}`}
                              className="self-start underline-offset-4 hover:underline"
                            >
                              {series.title}
                            </Link>
                          )}
                          <p className="italic">
                            {title}
                            {subtitle && <> — {subtitle}</>}
                          </p>
                        </div>
                        {author && (
                          <Link
                            href={`/authors/${author.slug.current}`}
                            className="self-start underline-offset-4 hover:underline"
                          >
                            {author.name}
                          </Link>
                        )}
                      </div>
                      <ul className="flex flex-col list-none">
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
                    </div>
                  </div>
                )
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

            {/* Body text justified and hyphenated (in the page's language)
                to keep the word spacing even. Set on the normal paragraphs
                themselves ([&_.pStyle]:), since SanityPortableText gives
                each one its own alignment (text-left, or text-center in
                interviews); interviews are justified too. Other styles
                (names, preamble…) keep their own alignment */}
            <div
              ref={bodyRef}
              // Text light grey except the line in the middle of the
              // screen, while focus is on (globals.css; useReaderFocus)
              data-reader-focus
              // Full width, 20px in (as the 12 columns): the article layout
              // sets the text's width (columns 4–9 on desktop) and places
              // the images
              // Desktop: the body text 21px (28px lines), about 70
              // characters a line across columns 4–9
              className="px-5 pt-6 [&_.pStyle]:text-justify [&_.pStyle]:hyphens-auto lg:[&_.pStyle]:text-[21px] lg:[&_.pStyle]:leading-[28px]"
            >
              {body && (
                <SanityPortableText
                  value={body}
                  category={category}
                  articleLayout
                />
              )}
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
          {/* Colophon and the series' other articles */}
          <ArticleFooter slug={slug} />
        </ScrollContainerContext.Provider>
      </motion.div>
    </>
  );
}
