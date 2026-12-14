"use client";

import { useState } from "react";
import { motion } from "motion/react";
import { useTranslations } from "next-intl";
import { Link } from "@/i18n/navigation";
import OverlayTitle, { type TitlePart } from "./OverlayTitle";
import {
  ARTICLE_TOKEN,
  ISSUE_TOKEN,
  type HeroPageKey,
} from "@/lib/heroDefaults";
import { useArticles } from "@/lib/contexts/ArticlesContext";
import { useIssues } from "@/lib/contexts/IssuesContext";
import { articleTitle } from "@/lib/articleTitle";
import { issueNumberLabel, issueTitle } from "@/lib/issueTitle";

// How the page reveals itself (ms from its opening): first the logo, there
// at once (data-own-reveal: not hidden by PageReveal),
// then the header and the text, fading in, then the large title, typed out,
// and last "Affären ☟"
const TEXT_AT = 1000;
const TITLE_AT = 2100;

// The large title's text (Hero Pages: heroText) in pieces: the newest
// issue's and article's titles, in place of their tokens, each a link to
// its page
export function useHeroTitleParts(heroText?: string): TitlePart[] {
  const newest = [...useIssues()].sort(
    (a, b) => b.issueNumber - a.issueNumber,
  )[0];
  // (The articles come newest first)
  const newestArticle = useArticles().articles[0];
  return (heroText?.trim() ?? "")
    .split(new RegExp(`(${ISSUE_TOKEN}|${ARTICLE_TOKEN})`))
    .map((text) => {
      if (text === ISSUE_TOKEN)
        return newest
          ? {
              text: `${issueNumberLabel(newest, { hash: false }).replace("/", "-")} ${issueTitle(newest.title)}`,
              href: `/shop/${newest.slug.current}`,
            }
          : { text: "" };
      if (text === ARTICLE_TOKEN)
        return newestArticle
          ? {
              text: articleTitle(newestArticle.title),
              href: `/articles/${newestArticle.slug.current}`,
            }
          : { text: "" };
      return { text };
    })
    .filter(({ text }) => text);
}

// The hero of the home page, the articles page and the subscribe page, each
// on or off and with its texts from Hero Pages in Sanity (lib/heroPages):
// the logo (in the middle of the screen on the home page, at the top on the
// others), `header` and `text`, small, in the middle, `heroText` large over
// them, and "Affären ☟" (`page`'s own) at the screen's bottom, scrolling
// down to what follows. A screen and a half tall: the large text scrolls
// away at once, the small stays in its place until the grid comes up over
// it, the menu and "Korg" at its top (LLNav: HERO_DROP, the same 150vh)
export default function PageHero({
  page,
  header,
  text,
  heroText,
}: {
  page: HeroPageKey;
  header?: string;
  text?: string;
  heroText?: string;
}) {
  const t = useTranslations();
  const home = page === "shop";
  const titleParts = useHeroTitleParts(heroText);
  // (The home page's large title is hidden here: HomeTitle shows it, once
  // the page has loaded)
  const hasTitle = !home && titleParts.some(({ text }) => text.trim());
  const jump = {
    shop: t("Nav.shop"),
    articles: t("Nav.articles"),
    subscribe: t("Checkout.plansTitle"),
  }[page];
  // The large title typed out (or none to type)
  const [typed, setTyped] = useState(!hasTitle);
  return (
    <section
      data-own-reveal
      className="relative h-[150vh] w-full shrink-0 bg-background"
    >

      {/* The logo, in the middle of the navbar's columns. On the home page
          fixed in the middle of the screen until the menu's and "Korg"'s
          row (LLNav: the same size and line) comes up to it, then moving up
          with it, to the top of the screen; on the others at the top from
          the start. (Banner hidden: with it, max(2rem,…).)
          Under the menu (z-90) and an open issue (z-85) */}
      <p
        className={`pointer-events-none fixed inset-x-0 top-(--top) z-80 px-5 text-center font-baskervilleNeoText text-2 [--half:calc(var(--text-2)*0.8)] [--top:1.25rem] lg:pl-10 lg:[--top:calc(1.25rem-0.324*var(--text-2))] ${home ? "translate-y-[min(calc(50vh-var(--half)-var(--top)),max(0px,calc(150vh-var(--nav-scroll,0px))))]" : ""}`}
      >
        <Link href="/" className="pointer-events-auto">
          L&apos;Amour — La Mort
        </Link>
      </p>
      {/* Fixed to the screen, but cut off at the hero's bottom edge (the
          clip path cuts what's fixed in it too), so the grid coming up wipes
          them away: the small text, and the link down */}
      <div className="pointer-events-none absolute inset-0 font-baskervilleNeoText text-2 [clip-path:inset(0)]">
        {/* The header and the text: in the middle of the screen; on the home
            page right below the logo (half a line down from the middle) */}
        {(header || text) && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: TEXT_AT / 1000, duration: 0.6 }}
            className={`fixed inset-x-0 flex flex-col items-center gap-y-5 px-5 text-center lg:pl-10 ${home ? "top-[calc(50vh+var(--text-2)*0.8)]" : "top-0 h-screen justify-center"}`}
          >
            {header && <p>{header}</p>}
            {text && (
              <p className="max-w-md whitespace-pre-line text-balance">
                {text}
              </p>
            )}
          </motion.div>
        )}
        {/* "Affären ☟": down to what's right after the hero; 20px from
            the screen's bottom, coming up from below it once the large title
            is typed out (invisible until then: not clickable), then pulsating
            slowly (animate-slow-pulse: globals.css) */}
        <motion.div
          initial={false}
          animate={
            typed
              ? { y: 0, opacity: 1, visibility: "visible" }
              : { y: 60, opacity: 0, visibility: "hidden" }
          }
          transition={{
            duration: 1.2,
            ease: "easeOut",
            visibility: { duration: 0 },
          }}
          className="fixed inset-x-0 bottom-5 flex justify-center px-5 lg:pl-10"
        >
          <button
            type="button"
            onClick={(e) =>
              window.scrollTo({
                // (Banner hidden: with it, less its 32px)
                top: e.currentTarget.closest("section")?.offsetHeight,
                behavior: "smooth",
              })
            }
            className="animate-slow-pulse pointer-events-auto flex cursor-pointer hover:[animation-play-state:paused] items-baseline gap-x-2 underline-offset-4 hover:underline"
          >
            {jump}
            <span
              aria-hidden
              className="font-baskervilleNeoDisplay leading-none"
            >
              ☟
            </span>
          </button>
        </motion.div>
      </div>
      {hasTitle && (
        <OverlayTitle
          as="h1"
          // Over the menu where it's there from the start (LLNav)
          overMenu={!home}
          // The home page: fixed over the whole screen, all the columns
          // wide, on the page's background at 80%, blurred (what's under it showing
          // through; clicks pass to it). Over the menu and "Korg" (z-90),
          // under the cart (z-100)
          at={home ? "fixed inset-0 z-95 bg-background/80" : undefined}
          wide={home}
          top={home}
          keepSize
          typeAfter={TITLE_AT}
          onTyped={() => setTyped(true)}
        >
          {titleParts}
        </OverlayTitle>
      )}
    </section>
  );
}
