import { defineField, defineType } from "sanity";
import { HEADING_FONTS } from "../../lib/headingFonts";
import { HEX_COLOR } from "../../lib/hexColor";
import { ARTICLE_TOKEN, ISSUE_TOKEN } from "../../lib/heroDefaults";
import { ColorInput } from "../ColorInput";
import { PAGE_CONTENT } from "./page";

// A page's hero: a full screen with an image, its heading and a text under it;
// with `content`, the page's own content below it too (text, images and
// layout blocks, as the pages made in "Pages")
const heroField = (
  name: string,
  title: string,
  heading: string,
  content = false,
) =>
  defineField({
    name,
    title,
    type: "object",
    description: "The page's first screen: an image, a heading and a text",
    group: "heroes",
    fields: [
      defineField({
        name: "heading",
        title: "Heading",
        type: "string",
        placeholder: heading,
      }),
      defineField({
        name: "headingEn",
        title: "Heading (English)",
        type: "string",
        description: "The English site's (the one above if empty)",
      }),
      defineField({
        name: "text",
        title: "Text",
        type: "text",
        rows: 4,
        description: "Below the heading",
      }),
      defineField({
        name: "textEn",
        title: "Text (English)",
        type: "text",
        rows: 4,
        description: "The English site's (the one above if empty)",
      }),
      defineField({
        name: "image",
        title: "Image",
        type: "image",
        fields: [
          defineField({ name: "alt", title: "Alt Text", type: "string" }),
        ],
      }),
      ...(content
        ? [
            defineField({
              name: "content",
              title: "Page content",
              type: "array",
              of: PAGE_CONTENT,
              description:
                "Below the first screen: text with headings and links, images, images vertical or in a grid, PDFs",
            }),
            defineField({
              name: "contentEn",
              title: "Page content (English)",
              type: "array",
              of: PAGE_CONTENT,
              description: "The English site's (the one above if empty)",
            }),
          ]
        : []),
    ],
  });

// Settings for the whole site (one document)
export default defineType({
  name: "siteSettings",
  title: "Site Settings",
  type: "document",
  groups: [
    { name: "news", title: "News", default: true },
    { name: "articles", title: "Articles" },
    { name: "heroes", title: "About, Subscribe & Checkout" },
    { name: "colors", title: "Colors" },
  ],
  fields: [
    // The large title over the home page (HomeTitle)
    defineField({
      name: "news",
      title: "News",
      type: "object",
      description: `The large text over the home page when it opens. ${ISSUE_TOKEN} becomes the newest issue's number and title, ${ARTICLE_TOKEN} the newest article's title, each a link`,
      group: "news",
      fields: [
        defineField({
          name: "hidden",
          title: "Hide the news",
          type: "boolean",
          options: { layout: "checkbox" },
        }),
        defineField({
          name: "text",
          title: "Text",
          type: "string",
          placeholder: `Nytt nummer ute nu: ${ISSUE_TOKEN}`,
        }),
        defineField({
          name: "textEn",
          title: "Text (English)",
          type: "string",
          description: "The English site's (the one above if empty)",
          placeholder: `New issue out now: ${ISSUE_TOKEN}`,
        }),
      ],
    }),
    defineField({
      name: "headingFont",
      title: "News heading font",
      type: "string",
      description: "The large text's font: the news and the articles' headings",
      group: ["news", "articles"],
      options: { list: [...HEADING_FONTS], layout: "radio" },
      initialValue: HEADING_FONTS[0].value,
    }),
    defineField({
      name: "articleHeading",
      title: "Article heading",
      type: "string",
      description:
        "The large title over each article's page. Off unless turned on",
      group: "articles",
      options: {
        list: [
          { title: "On", value: "on" },
          { title: "Off", value: "off" },
        ],
        layout: "radio",
        direction: "horizontal",
      },
      initialValue: "off",
    }),
    heroField("aboutHero", "About page", "Om LL", true),
    heroField("subscribeHero", "Subscribe page", "Prenumerera", true),
    heroField("checkoutHero", "Checkout page", "Kassa"),
    defineField({
      name: "primaryColor",
      title: "Primary color",
      type: "string",
      description:
        "Buttons, hovers and accents on the whole site, e.g. #6f0000. Empty: the built-in dark red",
      group: "colors",
      components: { input: ColorInput },
      validation: (r) =>
        r
          .regex(HEX_COLOR, { name: "hex color" })
          .error("Write the color as # and six digits, e.g. #6f0000"),
    }),
  ],
  preview: { prepare: () => ({ title: "Site Settings" }) },
});
