import type { Metadata } from "next";
import type { Locale } from "next-intl";
import { setRequestLocale } from "next-intl/server";
import { notFound } from "next/navigation";
import PasswordForm from "@/components/PasswordForm";
import PageBlocks from "@/components/PageBlocks";
import { TEXT_COLUMNS } from "@/components/SanityPortableText";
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
    ...((page.passwordProtected || !page.inMenu) && {
      robots: { index: false, follow: false },
    }),
  };
}

// A page made in the CMS ("Pages"): its title and text, in the columns the
// articles' text has, and its layout blocks (PageBlocks); password protected, the password form until it's given
export default async function CustomPage({ params }: Props) {
  const { locale, slug } = await params;
  setRequestLocale(locale as Locale);
  const page = await getPage(slug, locale);
  if (!page) notFound();
  const open = await canSee(page);

  return (
    <div className="min-h-dvh pt-30 pb-20 font-baskervilleNeoText text-4 lg:pt-27">
      <div className={`${TEXT_COLUMNS} px-6 pb-6`}>
        <h1 className="text-6">{page.title}</h1>
      </div>
      {open ? (
        // Its text, images and layout blocks
        page.body && <PageBlocks value={page.body} />
      ) : (
        <div className={`${TEXT_COLUMNS} px-6`}>
          <PasswordForm action={unlockPage.bind(null, slug)} />
        </div>
      )}
    </div>
  );
}
