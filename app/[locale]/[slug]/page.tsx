import type { Metadata } from "next";
import type { Locale } from "next-intl";
import { setRequestLocale } from "next-intl/server";
import { notFound } from "next/navigation";
import PasswordForm from "@/components/PasswordForm";
import SanityPortableText, {
  TEXT_COLUMNS,
} from "@/components/SanityPortableText";
import { canSee, getPage } from "@/lib/sanity/pages";
import { unlockPage } from "./actions";

// Each visit: a protected page depends on the visitor's cookie
export const dynamic = "force-dynamic";

type Props = { params: Promise<{ locale: string; slug: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale, slug } = await params;
  const page = await getPage(slug, locale);
  if (!page) return {};
  return {
    title: page.title,
    ...((page.passwordProtected || !page.inMenu) && { robots: { index: false, follow: false } }),
  };
}

// A page made in the CMS ("Pages"): its title and text, in the columns the
// articles' text has; password protected, the password form until it's given
export default async function CustomPage({ params }: Props) {
  const { locale, slug } = await params;
  setRequestLocale(locale as Locale);
  const page = await getPage(slug, locale);
  if (!page) notFound();
  const open = await canSee(page);

  return (
    <div className="min-h-dvh px-5 pt-30 pb-20 font-baskervilleNeoText text-4 lg:pl-10 lg:pr-5 lg:pt-27">
      <div className={`${TEXT_COLUMNS} pb-10`}>
        <h1 className="text-6">{page.title}</h1>
      </div>
      {open ? (
        page.body && (
          // Short paragraphs at the column's left too; the headings' sizes
          <div className="[&_h1]:text-6 [&_h2]:text-4 [&_h2]:font-bold [&_p]:w-full">
            <SanityPortableText value={page.body} articleLayout />
          </div>
        )
      ) : (
        <div className={TEXT_COLUMNS}>
          <PasswordForm action={unlockPage.bind(null, slug)} />
        </div>
      )}
    </div>
  );
}
