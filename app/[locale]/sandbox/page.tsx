import type { Metadata } from "next";
import type { Locale } from "next-intl";
import { setRequestLocale } from "next-intl/server";
import EditorsSection from "@/components/EditorsSection";
import SubscriptionPlans from "@/components/SubscriptionPlans";
import Buttons from "@/components/sandbox/Buttons";
import Components from "@/components/sandbox/Components";
import Inputs from "@/components/sandbox/Inputs";
import Type from "@/components/sandbox/Type";
import { Section, Specimen } from "@/components/sandbox/parts";

export const revalidate = 3600;
export const metadata: Metadata = {
  title: "Sandbox",
  robots: { index: false, follow: false },
};

const SECTIONS = [
  ["type", "Type"],
  ["colors", "Colors"],
  ["buttons", "Buttons"],
  ["inputs", "Inputs"],
  ["text", "Text components"],
  ["cards", "Covers and cards"],
  ["menus", "Menus and bars"],
  ["heroes", "Heroes"],
  ["sections", "Page sections"],
  ["elsewhere", "Not shown here"],
];

// The parts that run the whole page, or need one of their own
const ELSEWHERE = [
  [
    "LLNav, CartDrawer, DrunkFilter, Footer, PageReveal",
    "already around this page",
  ],
  ["ShopClient, HomeTitle, GridAddress", "the home page"],
  ["ArticlesPageClient", "the articles page"],
  ["SeriesPageClient", "a series' page"],
  ["ArticleReader, ArticlesSubmenu, SanityPortableText", "an article's page"],
  ["IssuePage, ShopIssueCard", "an issue's page"],
  ["CheckoutClient, AddPlanToCart", "the checkout and the subscribe page"],
  ["ClearCart", "empties the cart"],
  ["ColorTheme", "changes the whole page's look"],
  ["CookieAccept, BackgroundMedia, HeroVideo", "switched off on the site"],
];

// Everything the site is built of, on one page: type, colours, buttons,
// inputs and components. Not linked to, nor indexed
export default async function Sandbox({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  setRequestLocale(locale as Locale);
  return (
    // Clear of the vertical menu (--nav-room)
    <div className="min-w-0 px-5 pt-30 lg:pt-27 lg:pl-(--nav-room)">
      <h1 className="pb-5 font-baskervilleNeoText text-6">Sandbox</h1>
      <nav className="flex flex-wrap gap-x-5 pb-20 font-baskervilleNeoText text-2">
        {SECTIONS.map(([id, title]) => (
          <a
            key={id}
            href={`#${id}`}
            className="underline-offset-4 hover:underline"
          >
            {title}
          </a>
        ))}
      </nav>
      <Type />
      <Buttons />
      <Inputs />
      <Components />
      <Section id="sections" title="Page sections">
        <Specimen name="SubscriptionPlans">
          <SubscriptionPlans />
        </Specimen>
        <Specimen name="EditorsSection" frame="h-80">
          <EditorsSection />
        </Specimen>
      </Section>
      <Section id="elsewhere" title="Not shown here">
        <dl className="grid gap-x-5 font-baskervilleNeoText text-2 lg:grid-cols-2">
          {ELSEWHERE.map(([names, where]) => (
            <div key={names} className="contents">
              <dt className="max-lg:pt-3">{names}</dt>
              <dd className="text-neutral-500">{where}</dd>
            </div>
          ))}
        </dl>
      </Section>
    </div>
  );
}
