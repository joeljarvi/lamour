// The pages made in the CMS ("Pages"), each at "/<its slug>". Their
// documents' ids start with this: Sanity keeps ids with a dot private, so
// the site's public dataset doesn't give away a protected page's password
// or text (NewPage in sanity/ makes them so)
export const PAGE_ID_PREFIX = "page.";

// The addresses the site's own pages have (no CMS page there)
export const RESERVED_SLUGS = [
  "about",
  "affar",
  "api",
  "articles",
  "authors",
  "checkout",
  "demo",
  "en",
  "sandbox",
  "shop",
  "studio",
  "subscribe",
  "sv",
];

// "Om vår förening!" → "om-var-forening"
export function slugify(text: string) {
  return text
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 96);
}
