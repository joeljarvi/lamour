import type { Metadata } from "next";
import {
  Baskervville,
  Baskervville_SC,
  UnifrakturMaguntia,
} from "next/font/google";
import localFont from "next/font/local";
import "../globals.css";
import LLNav from "@/components/LLNav";
import type { NavPlan } from "@/components/NavSubmenu";
import CartDrawer from "@/components/CartDrawer";
import Footer from "@/components/Footer";
import { client } from "@/lib/sanity/client";
import { getHeroesShown } from "@/lib/heroPages";
import {
  issuesQuery,
  articlesQuery,
  seriesQuery,
  subscriptionPlansQuery,
} from "@/lib/sanity/queries";
import { IssuesProvider } from "@/lib/contexts/IssuesContext";
import { QueueProvider } from "@/lib/contexts/QueueContext";
import { ArticlesProvider } from "@/lib/contexts/ArticlesContext";
import { CartProvider } from "@/lib/contexts/CartContext";
import type { Issue } from "@/lib/contexts/IssuesContext";
import type { Article, Series } from "@/lib/contexts/ArticlesContext";
import { NextIntlClientProvider, hasLocale } from "next-intl";
import { setRequestLocale } from "next-intl/server";
import { notFound } from "next/navigation";
import { routing } from "@/i18n/routing";
import BackgroundStripes from "@/components/BackgroundStripes";
import DrunkFilter from "@/components/DrunkFilter";
import PageReveal from "@/components/PageReveal";

export const revalidate = 3600;

const unifraktur = UnifrakturMaguntia({
  variable: "--font-unifraktur-maguntia",
  display: "swap",
  weight: "400",
  subsets: ["latin"],
});

const baskervilleSC = Baskervville_SC({
  variable: "--font-baskervilleSC",
  display: "swap",
  weight: "400",
  subsets: ["latin"],
});

const baskerville = Baskervville({
  variable: "--font-baskerville",
  display: "swap",
  weight: "400",
  subsets: ["latin"],
});

const baskervilleOldFace = localFont({
  src: "../BASKVILL.ttf",
  variable: "--font-baskerville-old-face",
  display: "swap",
});

const baskervilleClassic = localFont({
  src: "../Baskerville-01.ttf",
  variable: "--font-baskervilleClassic",
  display: "swap",
});

const universTypewriter = localFont({
  src: [
    {
      path: "../../public/fonts/univers-typewriter/UniversNextTypewrtrPro-Rg.woff2",
      weight: "400",
      style: "normal",
    },
    {
      path: "../../public/fonts/univers-typewriter/UniversNextTypewrtrPro-It.woff2",
      weight: "400",
      style: "italic",
    },
    {
      path: "../../public/fonts/univers-typewriter/UniversNextTypewrtrPro-Bd.woff2",
      weight: "700",
      style: "normal",
    },
    {
      path: "../../public/fonts/univers-typewriter/UniversNextTypewrtrPro-BdIt.woff2",
      weight: "700",
      style: "italic",
    },
  ],
  variable: "--font-univers-tw",
  display: "swap",
});

const johnSans = localFont({
  src: "../../public/fonts/john-sans/JohnSans-Bold.woff2",
  weight: "700",
  variable: "--font-john-sans",
  display: "swap",
});

const baskervilleNeoDisplay = localFont({
  src: [
    {
      path: "../../public/fonts/baskerville-neo/display/BaskervilleNeo-Display.woff2",
      weight: "400",
      style: "normal",
    },
    {
      path: "../../public/fonts/baskerville-neo/display/BaskervilleNeo-DisplayItalic.woff2",
      weight: "400",
      style: "italic",
    },
  ],
  variable: "--font-baskerville-neo-display",
  display: "swap",
});

const baskervilleNeoText = localFont({
  src: [
    {
      path: "../../public/fonts/baskerville-neo/text/BaskervilleNeo-Text.woff2",
      weight: "400",
      style: "normal",
    },
    {
      path: "../../public/fonts/baskerville-neo/text/BaskervilleNeo-TextItalic.woff2",
      weight: "400",
      style: "italic",
    },
    {
      path: "../../public/fonts/baskerville-neo/text/BaskervilleNeo-TextBold.woff2",
      weight: "700",
      style: "normal",
    },
  ],
  variable: "--font-baskerville-neo-text",
  display: "swap",
});

// ABC Diatype (regular): `font-diatype`
const abcDiatype = localFont({
  src: "../../public/fonts/ABCDiatype-Regular.woff2",
  weight: "400",
  style: "normal",
  variable: "--font-abc-diatype",
  display: "swap",
});

// Univers Next Black Condensed: `font-universBlackCond`
const universBlackCond = localFont({
  src: "../../public/fonts/UniversNextPro-BlackCond.ttf",
  weight: "900",
  style: "normal",
  variable: "--font-univers-black-cond",
  display: "swap",
});

// Univers Next Black Extended: `font-universBlackExt`
const universBlackExt = localFont({
  src: "../../public/fonts/UniversNextPro-BlackExt.ttf",
  weight: "900",
  style: "normal",
  variable: "--font-univers-black-ext",
  display: "swap",
});

// Univers Next Extra Black: `font-universXBlack`
const universXBlack = localFont({
  src: "../../public/fonts/universnextpro-xblack-webfont.woff2",
  weight: "950",
  style: "normal",
  variable: "--font-univers-xblack",
  display: "swap",
});

// Egyptienne E: `font-egyptienne`
const egyptienne = localFont({
  src: "../../public/fonts/Egyptienne-E.woff",
  weight: "400",
  style: "normal",
  variable: "--font-egyptienne-e",
  display: "swap",
});

// Venus Acier: `font-venusAcier`
const venusAcier = localFont({
  src: "../../public/fonts/Venus+Acier.otf",
  weight: "400",
  style: "normal",
  variable: "--font-venus-acier-face",
  display: "swap",
});

// Venus Plomb: `font-venusPlomb`
const venusPlomb = localFont({
  src: "../../public/fonts/Venus+Plomb.otf",
  weight: "400",
  style: "normal",
  variable: "--font-venus-plomb-face",
  display: "swap",
});

// Rage: `font-rage`
const rage = localFont({
  src: "../../public/fonts/RAGE_1.ttf",
  weight: "400",
  style: "normal",
  variable: "--font-rage-script",
  display: "swap",
});

export const metadata: Metadata = {
  title: "Create Next App",
  description: "Generated by create next app",
};

export function generateStaticParams() {
  return routing.locales.map((locale) => ({ locale }));
}

export default async function RootLayout({
  children,
  params,
}: Readonly<{
  children: React.ReactNode;
  params: Promise<{ locale: string }>;
}>) {
  const { locale } = await params;
  if (!hasLocale(routing.locales, locale)) notFound();
  setRequestLocale(locale);

  let issues: Issue[] = [];
  let articles: Article[] = [];
  let series: Series[] = [];
  let plans: NavPlan[] = [];

  // Which pages have their hero (Hero Pages in Sanity)
  const heroes = await getHeroesShown(locale);

  try {
    [issues, articles, series, plans] = await Promise.all([
      client.fetch(issuesQuery),
      client.fetch(articlesQuery),
      client.fetch(seriesQuery),
      client.fetch(subscriptionPlansQuery),
    ]);
  } catch {
    // Sanity not yet configured
  }

  return (
    // The red (redwine) colour theme on every page (globals.css)
    <html lang={locale} className="theme-redwine">
      <body
        className={`${baskerville.variable} ${baskervilleOldFace.variable} ${baskervilleClassic.variable} ${baskervilleSC.variable} ${universTypewriter.variable} ${johnSans.variable} ${baskervilleNeoDisplay.variable} ${baskervilleNeoText.variable} ${unifraktur.variable} ${abcDiatype.variable} ${universBlackCond.variable} ${universBlackExt.variable} ${universXBlack.variable} ${egyptienne.variable} ${venusAcier.variable} ${venusPlomb.variable} ${rage.variable} antialiased`}
      >
        {/* Striped background, fixed behind the page */}

        {/* The loader (the name cycling through the fonts on a full page
            load) is off; a full load of the home page shows the navbar in
            its loading state instead (LLNav: useLoadProgress) */}
        <NextIntlClientProvider>
          {/* Each page revealed in order: wordmark, content, navigation
              (inside the provider: it reads the page's path) */}
          <PageReveal />
          <CartProvider>
            <IssuesProvider issues={issues}>
              <ArticlesProvider articles={articles} series={series}>
                <QueueProvider>
                  <LLNav plans={plans} heroes={{ ...heroes, shop: false }} />
                  {/* The page's content: revealed after the wordmark,
                      before the navigation (PageReveal) */}
                  <div data-reveal-part="content">
                    {children}
                    <Footer />
                  </div>
                </QueueProvider>
              </ArticlesProvider>
              {/* Inside IssuesProvider: looks up each item's image and weight */}
              <CartDrawer />
            </IssuesProvider>
          </CartProvider>
          {/* "Drunk filter" toggle, bottom right, on every page */}
          <DrunkFilter />
          {/* The cookie bar is off for now: <CookieAccept /> */}
        </NextIntlClientProvider>
      </body>
    </html>
  );
}
