import "server-only";
import { createHmac, timingSafeEqual } from "node:crypto";
import { cache } from "react";
import { cookies } from "next/headers";
import { groq } from "next-sanity";
import type { PortableTextBlock } from "@portabletext/react";
import { PAGE_ID_PREFIX } from "@/lib/customPages";
import { client } from "./client";

// The CMS pages are private documents (PAGE_ID_PREFIX): read with the
// site's token, on the server only. Without it (SANITY_API_READ_TOKEN)
// there are none
const token = process.env.SANITY_API_READ_TOKEN;
const pagesClient = token
  ? client.withConfig({ token, useCdn: false, perspective: "published" })
  : null;

const PAGES = `_type == "page" && _id in path("${PAGE_ID_PREFIX}**") && defined(slug.current)`;

// A page in the menu (all but those with "Show in main menu" unchecked)
export type NavPage = { href: string; title: string };

export async function getNavPages(locale: string): Promise<NavPage[]> {
  if (!pagesClient) return [];
  try {
    return await pagesClient.fetch<NavPage[]>(
      groq`*[${PAGES} && showInMenu != false] | order(coalesce(order, 100000) asc, _createdAt asc) {
        "href": "/" + slug.current,
        "title": select($locale == "en" => coalesce(titleEn, title), title)
      }`,
      { locale },
    );
  } catch {
    return [];
  }
}

export type Page = {
  _id: string;
  title: string;
  // Text, images and the layout blocks (PageBlocks)
  body: PortableTextBlock[] | null;
  passwordProtected: boolean;
  inMenu: boolean;
  password: string | null;
};

// One page, its password included: never hand it whole to a client
// component
export const getPage = cache(
  async (slug: string, locale: string): Promise<Page | null> =>
    pagesClient
      ? pagesClient.fetch<Page | null>(
          groq`*[${PAGES} && slug.current == $slug][0] {
            _id,
            "title": select($locale == "en" => coalesce(titleEn, title), title),
            "body": select($locale == "en" => coalesce(bodyEn, body), body)[] {
              ...,
              _type == "pdfViewer" => { ..., "url": file.asset->url }
            },
            "passwordProtected": passwordProtected == true,
            "inMenu": showInMenu != false,
            password
          }`,
          { slug, locale },
        )
      : null,
);

/* ─── Password protected pages ─── */

// What the visitor's cookie holds once they've given the page's password:
// made from the password, so a new one locks the page again
const key = (page: Page, password: string) =>
  createHmac("sha256", token!).update(`${page._id}:${password}`).digest("hex");
const same = (a: string, b: string) =>
  a.length === b.length && timingSafeEqual(Buffer.from(a), Buffer.from(b));
const cookieName = (page: Page) =>
  `ll-page-${page._id.slice(PAGE_ID_PREFIX.length)}`;

// Whether the visitor may see the page. (Protected without a password: no
// one may)
export async function canSee(page: Page) {
  if (!page.passwordProtected) return true;
  const password = page.password?.trim();
  const given = (await cookies()).get(cookieName(page))?.value;
  return !!password && !!given && same(given, key(page, password));
}

// The page's password given: remembered for 30 days if it's right
export async function unlock(page: Page, given: string) {
  const password = page.password?.trim();
  if (!password || !same(key(page, given.trim()), key(page, password)))
    return false;
  (await cookies()).set(cookieName(page), key(page, password), {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 60 * 60 * 24 * 30,
  });
  return true;
}
