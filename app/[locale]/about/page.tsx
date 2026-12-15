import type { Locale } from "next-intl";
import { getTranslations, setRequestLocale } from "next-intl/server";
import Hero from "@/components/Hero";
import { getHero } from "@/lib/siteSettings";

export const revalidate = 3600;

const ABOUT_TEXT =
  "Sedan 2017 har vi samlat ung litteratur under ett skevt konsthistoriskt paraply och publicerat över hundra författare och konstnärer i början, mitten, och slutet av sina karriärer. Målet? Att ge skimret av ett samlad förtrupp. Att historisera allt nu. En tids skrift av text och bild.";

// About us: its hero ("Om LL" unless set in Site Settings), the about
// text right below its heading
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
    <Hero title={heading ?? t("about")} image={image}>
      <p className="max-w-prose text-2 text-pretty lg:text-4">{ABOUT_TEXT}</p>
    </Hero>
  );
}
