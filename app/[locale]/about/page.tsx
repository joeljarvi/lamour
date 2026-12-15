import type { Locale } from "next-intl";
import { getTranslations, setRequestLocale } from "next-intl/server";
import Hero from "@/components/Hero";
import { getHero } from "@/lib/siteSettings";

export const revalidate = 3600;

const ABOUT_TEXT =
  "Sedan 2017 har vi samlat ung litteratur under ett skevt konsthistoriskt paraply och publicerat över hundra författare och konstnärer i början, mitten, och slutet av sina karriärer. Målet? Att ge skimret av ett samlad förtrupp. Att historisera allt nu. En tids skrift av text och bild.";

// About us: its hero ("Om LL" unless set in Site Settings), then the about
// text; on desktop starting where the other pages' grids do (--nav-room)
export default async function AboutPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  setRequestLocale(locale as Locale);
  const t = await getTranslations("Nav");
  const { heading, image } = await getHero("about", locale);

  return (
    <div className="flex flex-col">
      <Hero title={heading ?? t("about")} image={image} />
      <div className="px-5 pt-20 pb-20 font-baskervilleNeoText text-2 lg:pt-15 lg:pr-10 lg:pl-(--nav-room) lg:text-4">
        <p className="max-w-prose hyphens-auto">{ABOUT_TEXT}</p>
      </div>
    </div>
  );
}
