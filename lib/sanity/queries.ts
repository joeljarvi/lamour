import { groq } from "next-sanity";

export const latestIssueQuery = groq`*[_type == "issue"] | order(issueNumber desc)[0] {
  _id,
  title,
  cover
}`;

export const issuesQuery = groq`*[_type == "issue"] | order(issueNumber desc) {
  _id,
  title,
  slug,
  issueNumber,
  language,
  cover,
  productImage,
  useProductImage,
  price,
  weight,
  inStock,
  publishedAt,
  releaseDate,
  dimensions,
  pageCount,
  isbn,
  binding,
  // The issue page's hero background: the Media Library item when one is
  // picked, else the uploaded Hero Image (shaped like backgroundMediaQuery)
  "heroMedia": select(
    defined(heroMediaItem) => heroMediaItem->{
      mediaType,
      image,
      poster,
      "videoUrl": video.asset->url
    },
    defined(heroImage.asset) => { "mediaType": "image", "image": heroImage }
  ),
  description,
  contributors,
  // Renamed from themeEditors; falls back to it for issues saved before
  "editors": coalesce(editors, themeEditors),
  quotes,
  credits,
  "previewImages": previewImages[] { _key, alt, asset }
}`;

export const issueBySlugQuery = groq`*[_type == "issue" && slug.current == $slug][0] {
  _id,
  title,
  slug,
  issueNumber,
  language,
  cover,
  productImage,
  useProductImage,
  // The issue page's hero background: the Media Library item when one is
  // picked, else the uploaded Hero Image (shaped like backgroundMediaQuery)
  "heroMedia": select(
    defined(heroMediaItem) => heroMediaItem->{
      mediaType,
      image,
      poster,
      "videoUrl": video.asset->url
    },
    defined(heroImage.asset) => { "mediaType": "image", "image": heroImage }
  ),
  "previewImages": previewImages[] { _key, alt, asset },
  description,
  contributors,
  // Renamed from themeEditors; falls back to it for issues saved before
  "editors": coalesce(editors, themeEditors),
  quotes,
  credits,
  price,
  weight,
  stripePriceId,
  inStock,
  publishedAt,
  releaseDate,
  dimensions,
  pageCount,
  isbn,
  binding
}`;

// A section background (Hero Media, Subscribe Media…), by its document id:
// the Media Library item chosen as its "Media in use" (Hero Media), or else
// what was uploaded on the document itself
export const backgroundMediaQuery = groq`*[_id == $id][0] {
  ...select(
    defined(active) => active->{
      mediaType,
      image,
      poster,
      "videoUrl": video.asset->url
    },
    {
      mediaType,
      image,
      poster,
      "videoUrl": video.asset->url
    }
  )
}`;

// "Intervjuer" is a category (Interview), not a series, though it's still
// a series document in Sanity: left out of the series, and its articles
// count as interviews outside any series. Once those articles have their
// Category set to Interview and their Series cleared, and the document is
// deleted, this changes nothing
// Checkout: the issues being bought (by id), with what the price and
// shipping are worked out from — read on the server, never trusted from
// the browser
export const checkoutIssuesQuery = groq`*[_type == "issue" && _id in $ids] {
  _id,
  title,
  issueNumber,
  price,
  weight,
  inStock,
  cover
}`;

// Checkout: the shipping price steps per zone (Shipping Rates in Sanity)
export const shippingRatesQuery = groq`*[_id == "shippingRates"][0] {
  sweden[] { maxWeight, price },
  europe[] { maxWeight, price },
  world[] { maxWeight, price },
  pickupEnabled,
  pickupAddress,
  extraOptions[] { title, titleEn, zones, extra, minDays, maxDays }
}`;

// The subscription plans offered on the subscribe page, in order
export const subscriptionPlansQuery = groq`*[_type == "subscriptionPlan" && active != false] | order(order asc, price asc) {
  _id,
  title,
  description,
  image,
  price,
  interval,
  intervalCount,
  zone
}`;

// Checkout: one subscription plan (by id)
export const subscriptionPlanQuery = groq`*[_type == "subscriptionPlan" && _id == $id && active != false][0] {
  _id,
  title,
  description,
  price,
  interval,
  intervalCount,
  zone
}`;

// An image with its size
const HERO_IMAGE = `{
  ...,
  "width": asset->metadata.dimensions.width,
  "height": asset->metadata.dimensions.height
}`;

// A page's content (Sanity: "Page content", PageBlocks): its PDFs' addresses
const PAGE_CONTENT = `[] { ..., _type == "pdfViewer" => { ..., "url": file.asset->url } }`;

// Site Settings in Sanity (lib/siteSettings)
export const siteSettingsQuery = groq`*[_id == "siteSettings"][0] {
  primaryColor,
  news,
  headingFont,
  articleHeading,
  "aboutHero": aboutHero {
    heading, headingEn, text, textEn, "image": image ${HERO_IMAGE},
    "content": content${PAGE_CONTENT},
    "contentEn": contentEn${PAGE_CONTENT}
  },
  "checkoutHero": checkoutHero { heading, headingEn, text, textEn, "image": image ${HERO_IMAGE} },
  // (Its image: until one is chosen, the one it had as "Subscribe Media")
  "subscribeHero": {
    "heading": subscribeHero.heading,
    "headingEn": subscribeHero.headingEn,
    "text": subscribeHero.text,
    "textEn": subscribeHero.textEn,
    "content": subscribeHero.content${PAGE_CONTENT},
    "contentEn": subscribeHero.contentEn${PAGE_CONTENT},
    "image": coalesce(
      subscribeHero.image,
      *[_id == "subscribeMedia"][0].image
    ) ${HERO_IMAGE}
  }
}`;

// Each page's hero, on or off, and its texts (lib/heroPages)
export const heroPagesQuery = groq`*[_id == "heroPages"][0] {
  shop,
  articles,
  subscribe
}`;

// The home hero's nav: every issue's cover, newest first (shown in the
// Affären row)
export const heroNavQuery = groq`{
  "issueCovers": *[_type == "issue" && defined(cover.asset)] | order(issueNumber desc) {
    _id,
    title,
    "href": "/shop/" + slug.current,
    "image": cover
  }
}`;

export const seriesQuery = groq`*[_type == "series" && title != "Intervjuer"] | order(title asc) {
  _id,
  title,
  slug,
  description,
  aboutText,
  coverImage
}`;

export const articlesQuery = groq`*[_type == "article"] | order(coalesce(publishedAt, _createdAt) desc) {
  _id,
  title,
  slug,
  "author": author->{name, slug},
  "issue": issue->{title, issueNumber},
  // Not "Intervjuer" (a category, see seriesQuery)
  "series": select(
    series->title == "Intervjuer" => null,
    series->{title, slug}
  ),
  seriesPart,
  coverImage,
  publishedAt,
  color,
  language,
  "category": coalesce(
    category,
    select(series->title == "Intervjuer" => "interview")
  ),
  "bodyLength": length(pt::text(body))
}`;

export const articleBySlugQuery = groq`*[_type == "article" && slug.current == $slug][0] {
  _id,
  title,
  subtitle,
  slug,
  "author": author->{name, slug, image, bio},
  "issue": issue->{title, issueNumber, slug},
  // Not "Intervjuer" (a category, see seriesQuery): its articles are
  // interviews outside any series, as in the articles list
  "series": select(
    series->title == "Intervjuer" => null,
    series->{title, slug, coverImage { asset->, alt }}
  ),
  seriesPart,
  language,
  otherLanguage,
  body,
  // The text in other languages, each after the main text
  versions[]{ _key, language, otherLanguage, label, body },
  colophon,
  colophonLanguage,
  colophonVersions[]{ _key, language, otherLanguage, body },
  "category": coalesce(
    category,
    select(series->title == "Intervjuer" => "interview")
  ),
  publishedAt,
  coverImage { asset->, alt }
}`;

export const authorBySlugQuery = groq`*[_type == "author" && slug.current == $slug][0] {
  _id,
  name,
  slug,
  bio,
  image,
  "articles": *[_type == "article" && references(^._id)] | order(publishedAt desc) {
    title,
    slug,
    publishedAt,
    "issue": issue->{title, issueNumber}
  }
}`;

// Every image in the Media Library (a video's poster in its place), for the
// home hero to pick one at random
export const mediaImagesQuery = groq`*[_type == "mediaItem" && (defined(image.asset) || defined(poster.asset))] | order(_createdAt asc) {
  "image": select(mediaType == "video" => poster, image)
}`;
