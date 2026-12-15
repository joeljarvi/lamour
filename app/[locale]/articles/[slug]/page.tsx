import type { Locale } from "next-intl";
import { setRequestLocale } from "next-intl/server";
import { client } from "@/lib/sanity/client";
import { articleBySlugQuery } from "@/lib/sanity/queries";
import ArticleReader, { type ArticleVersion } from "@/components/ArticleReader";
import { getSiteSettings } from "@/lib/siteSettings";
import { articleTitle } from "@/lib/articleTitle";
import { notFound } from "next/navigation";

export const revalidate = 3600;

type Article = {
  _id: string;
  title: string;
  subtitle?: string;
  slug: { current: string };
  author?: {
    name: string;
    slug: { current: string };
    image?: { asset: any; alt?: string };
    bio?: any[];
  };
  issue?: { title: string; issueNumber: number; slug: { current: string } };
  series?: {
    title: string;
    slug: { current: string };
    coverImage?: { asset: any; alt?: string };
  };
  coverImage?: { asset: any; alt?: string };
  body?: any[];
  language?: string;
  otherLanguage?: string;
  versions?: ArticleVersion[];
  colophonLanguage?: string;
  colophonVersions?: ArticleVersion[] | null;
  // Credits and notes, shown in the article's menu (Portable Text)
  colophon?: any[];
  category?: string;
  publishedAt?: string;
};

export default async function ArticlePage({
  params,
}: {
  params: Promise<{ locale: string; slug: string }>;
}) {
  const { locale, slug } = await params;
  setRequestLocale(locale as Locale);

  let article: Article | null = null;
  try {
    article = await client.fetch(articleBySlugQuery, { slug });
  } catch {
    // Sanity not yet configured
  }

  if (!article) notFound();
  const { articleHeading } = await getSiteSettings();

  return (
    <div className="">
      <ArticleReader
        slug={article.slug.current}
        title={articleTitle(article.title)}
        largeTitle={articleHeading}
        subtitle={article.subtitle}
        body={article.body}
        language={article.language}
        otherLanguage={article.otherLanguage}
        versions={article.versions}
        colophonLanguage={article.colophonLanguage}
        colophonVersions={article.colophonVersions}
        author={article.author}
        issue={article.issue}
        series={article.series}
        coverImage={article.coverImage}
        category={article.category}
        colophon={article.colophon}
        publishedAt={article.publishedAt}
      />
    </div>
  );
}
