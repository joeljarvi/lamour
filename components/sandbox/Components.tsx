"use client";

import { useState } from "react";
import ArticleCover from "@/components/ArticleCover";
import { Heading } from "@/components/ArticlesSubmenu";
import DiscountBanner from "@/components/DiscountBanner";
import FootnoteRef from "@/components/FootnoteRef";
import GridHero from "@/components/GridHero";
import Hero from "@/components/Hero";
import HeroArticlePage from "@/components/HeroArticlePage";
import IssueInfo from "@/components/IssueInfo";
import LogoNav from "@/components/LogoNav";
import { LanguageSettings } from "@/components/NavSubmenu";
import OverlayTitle from "@/components/OverlayTitle";
import PageHero from "@/components/PageHero";
import ReadMore from "@/components/ReadMore";
import { ScrambleText } from "@/components/ScrambleText";
import SeriesCover from "@/components/SeriesCover";
import ShopCover from "@/components/ShopCover";
import Ticker from "@/components/Ticker";
import { useArticles } from "@/lib/contexts/ArticlesContext";
import { useIssues } from "@/lib/contexts/IssuesContext";
import { useCart } from "@/lib/contexts/CartContext";
import { Section, Specimen } from "./parts";

const NAME = "L'Amour — La Mort";
const TEXT =
  "Varje nummer samlar essäer, skönlitteratur, poesi och konst kring ett tema. ";
const SCREEN = "h-[600px]";
const GRID = "grid grid-cols-2 gap-3 lg:grid-cols-3";
const WORDS = [NAME, "En Tids Skrift", "Meny"];

function Scramble() {
  const [i, setI] = useState(0);
  return (
    <button
      type="button"
      onClick={() => setI((n) => (n + 1) % WORDS.length)}
      className="cursor-pointer font-baskervilleNeoText text-4"
    >
      <ScrambleText text={WORDS[i]} appear />
    </button>
  );
}

function Fold() {
  const [open, setOpen] = useState(true);
  return (
    <Heading
      label="Serier"
      open={open}
      onToggle={() => setOpen(!open)}
      className="font-baskervilleNeoText text-2"
    />
  );
}

export default function Components() {
  const issues = useIssues();
  const { articles, series } = useArticles();
  const { addToCart } = useCart();
  const issue = issues[0];
  const article = articles[0];

  return (
    <>
      <Section id="text" title="Text components">
        <Specimen name="ScrambleText" note="click it">
          <Scramble />
        </Specimen>
        <Specimen name="Ticker" className="font-baskervilleNeoText text-2">
          <Ticker text={`${TEXT.repeat(4)} `} />
        </Specimen>
        <Specimen name="FootnoteRef" className="font-baskervilleNeoText text-4">
          Ett ord med fotnot
          <FootnoteRef id="sandbox" n={1} />
        </Specimen>
        <Specimen name="ReadMore" className="font-baskervilleNeoText text-4">
          <ReadMore>{TEXT.repeat(20)}</ReadMore>
        </Specimen>
        <Specimen name="OverlayTitle" frame={SCREEN}>
          <OverlayTitle>Nytt nummer ute nu</OverlayTitle>
        </Specimen>
      </Section>

      <Section id="cards" title="Covers and cards">
        {issue && (
          <>
            <Specimen name="ShopCover" className={GRID}>
              {issues.slice(0, 3).map((i) => (
                <ShopCover key={i._id} issue={i} />
              ))}
            </Specimen>
            <Specimen name="IssueInfo">
              <IssueInfo
                issue={issue}
                onAddToCart={() =>
                  addToCart({
                    id: issue._id,
                    title: issue.title,
                    price: `${issue.price ?? 0} SEK`,
                  })
                }
              />
            </Specimen>
          </>
        )}
        {article && (
          <>
            <Specimen name="ArticleCover" className={GRID}>
              {articles.slice(0, 3).map((a, i) => (
                <ArticleCover key={a._id} article={a} index={i} />
              ))}
            </Specimen>
          </>
        )}
        {series.length > 0 && (
          <Specimen name="SeriesCover" className={GRID}>
            {series.slice(0, 3).map((s, i) => (
              <SeriesCover
                key={s._id}
                series={s}
                index={i}
                count={
                  articles.filter(
                    (a) => a.series?.slug.current === s.slug.current,
                  ).length
                }
              />
            ))}
          </Specimen>
        )}
      </Section>

      <Section id="menus" title="Menus and bars">
        <Specimen name="Heading" note="the menu's foldable row">
          <Fold />
        </Specimen>
        <Specimen
          name="LanguageSettings"
          className="font-baskervilleNeoText text-2"
        >
          <LanguageSettings />
        </Specimen>
        <Specimen name="DiscountBanner" frame="h-15">
          <DiscountBanner />
        </Specimen>
        <Specimen name="LogoNav" frame="h-60">
          <LogoNav />
        </Specimen>
      </Section>

      <Section id="heroes" title="Heroes">
        <Specimen name="Hero" frame={SCREEN}>
          <Hero title="Om LL" />
        </Specimen>
        <Specimen name="GridHero" frame={SCREEN}>
          <GridHero
            title={NAME}
            tag="Serie"
            byline="Anna Andersson"
            note={TEXT}
            image={issue?.cover}
            alt={NAME}
          />
        </Specimen>
        <Specimen name="PageHero" frame={SCREEN}>
          <PageHero
            page="subscribe"
            header="En tids skrift"
            text={TEXT}
            heroText="Prenumerera"
          />
        </Specimen>
        <Specimen name="HeroArticlePage" frame={SCREEN}>
          <HeroArticlePage />
        </Specimen>
      </Section>
    </>
  );
}
