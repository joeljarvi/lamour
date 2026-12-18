import { defineArrayMember, defineField, defineType, type Rule } from "sanity";
import { PAGE_ID_PREFIX, RESERVED_SLUGS, slugify } from "../../lib/customPages";

// A page's contents (also the about and the subscribe page's, below their
// hero: Site Settings): text with headings and links, images, and layout
// blocks (images one under another or in a grid, a PDF)
export const PAGE_CONTENT = [
  {
    type: "block",
    styles: [
      { title: "Normal", value: "normal" },
      { title: "Heading 1", value: "h1" },
      { title: "Heading 2", value: "h2" },
      { title: "Quote", value: "quote" },
      { title: "Preamble", value: "preamble" },
    ],
    lists: [],
    marks: {
      decorators: [
        { title: "Strong", value: "strong" },
        { title: "Emphasis", value: "em" },
      ],
      annotations: [
        {
          name: "link",
          type: "object",
          title: "Link",
          fields: [
            {
              name: "href",
              type: "url",
              title: "URL",
              validation: (rule: Rule) =>
                rule.uri({ scheme: ["http", "https", "mailto"] }),
            },
          ],
        },
      ],
    },
  },
  {
    type: "image",
    title: "Image",
    options: { hotspot: true },
    fields: [
      defineField({ name: "alt", title: "Alt / Caption", type: "string" }),
    ],
  },
  // Layout blocks, between the text: images one under another, images in
  // the covers' grid, a PDF
  defineArrayMember({
    name: "verticalImages",
    type: "object",
    title: "Images, vertical",
    description:
      "One image a row, as large as the image on the hero pages (the size chosen in Settings)",
    fields: [
      defineField({
        name: "images",
        title: "Images",
        type: "array",
        of: [
          {
            type: "image",
            options: { hotspot: true },
            fields: [
              defineField({ name: "alt", title: "Alt text", type: "string" }),
              defineField({
                name: "caption",
                title: "Caption",
                type: "string",
                description: "Shown under the image",
              }),
            ],
          },
        ],
        options: { layout: "grid" },
        validation: (r) => r.min(1),
      }),
    ],
    preview: {
      select: { images: "images", media: "images.0" },
      prepare: ({ images, media }) => ({
        title: "Images, vertical",
        subtitle: `${images?.length ?? 0} images`,
        media,
      }),
    },
  }),
  defineArrayMember({
    name: "imageGrid",
    type: "object",
    title: "Images, grid",
    description: "As the shop's and the articles' grids",
    fields: [
      defineField({
        name: "items",
        title: "Items",
        type: "array",
        of: [
          {
            type: "object",
            name: "gridItem",
            title: "Item",
            fields: [
              defineField({
                name: "image",
                title: "Image",
                type: "image",
                options: { hotspot: true },
                fields: [
                  defineField({
                    name: "alt",
                    title: "Alt text",
                    type: "string",
                  }),
                ],
              }),
              defineField({
                name: "title",
                title: "Title",
                type: "string",
                description: "In bold under the image",
              }),
              defineField({
                name: "text",
                title: "Text",
                type: "string",
                description: "Under the title",
              }),
              defineField({
                name: "link",
                title: "Link",
                type: "string",
                description:
                  "Optional: the image and title lead here, e.g. /shop/drunk or https://…",
              }),
            ],
            preview: {
              select: { title: "title", subtitle: "text", media: "image" },
            },
          },
        ],
        validation: (r) => r.min(1),
      }),
    ],
    preview: {
      select: { items: "items", media: "items.0.image" },
      prepare: ({ items, media }) => ({
        title: "Images, grid",
        subtitle: `${items?.length ?? 0} items`,
        media,
      }),
    },
  }),
  defineArrayMember({
    name: "pdfViewer",
    type: "object",
    title: "PDF",
    description: "A PDF shown on the page, with a link to open it",
    fields: [
      defineField({
        name: "file",
        title: "PDF file",
        type: "file",
        options: { accept: "application/pdf" },
        validation: (r) => r.required(),
      }),
      defineField({
        name: "title",
        title: "Title",
        type: "string",
        description: "Shown above it",
      }),
    ],
    preview: {
      select: { title: "title", file: "file.asset.originalFilename" },
      prepare: ({ title, file }) => ({
        title: title || file || "PDF",
        subtitle: "PDF",
      }),
    },
  }),
];

// A page of its own, at "/<slug>", listed in the site's menu above
// "Om LL" once published (unless "Show in menu" is unchecked).
// Made with "New page" (sanity/NewPage)
export default defineType({
  name: "page",
  title: "Page",
  type: "document",
  groups: [
    { name: "content", title: "Content", default: true },
    { name: "settings", title: "Settings" },
  ],
  fieldsets: [
    {
      name: "english",
      title: "English",
      options: { collapsible: true, collapsed: true },
    },
  ],
  fields: [
    defineField({
      name: "title",
      title: "Title",
      type: "string",
      description: "Also its name in the menu",
      group: "content",
      validation: (r) => r.required(),
    }),
    defineField({
      name: "body",
      title: "Content",
      type: "array",
      of: PAGE_CONTENT,
      group: "content",
    }),
    defineField({
      name: "titleEn",
      title: "Title (English)",
      type: "string",
      description: "The English site's (the one above if empty)",
      group: "content",
      fieldset: "english",
    }),
    defineField({
      name: "bodyEn",
      title: "Content (English)",
      type: "array",
      of: PAGE_CONTENT,
      description: "The English site's (the one above if empty)",
      group: "content",
      fieldset: "english",
    }),
    defineField({
      name: "slug",
      title: "Address",
      type: "slug",
      description: "The page's address on the site: /…",
      group: "settings",
      options: { source: "title", slugify },
      validation: (r) =>
        r.required().custom((slug) => {
          const current = slug?.current;
          if (!current) return true;
          if (RESERVED_SLUGS.includes(current))
            return "The site already has a page at this address";
          return (
            current === slugify(current) ||
            "Only small letters (a–z), numbers and hyphens"
          );
        }),
    }),
    defineField({
      name: "showInMenu",
      title: "Show in menu",
      type: "boolean",
      description:
        "Unchecked: a secret page, only for those who have its address. Not in the menu, and search engines are asked not to list it",
      group: "settings",
      options: { layout: "checkbox" },
      initialValue: true,
    }),
    defineField({
      name: "order",
      title: "Place in the menu",
      type: "number",
      description:
        "Lowest first. Pages without a number come last, oldest first",
      group: "settings",
      hidden: ({ document }) => document?.showInMenu === false,
    }),
    defineField({
      name: "passwordProtected",
      title: "Password protected",
      type: "boolean",
      description:
        "Visitors must enter the password to see the page. Its title still shows (in the menu too, if it's there)",
      group: "settings",
      initialValue: false,
    }),
    defineField({
      name: "password",
      title: "Password",
      type: "string",
      description: "Changing it locks the page again for everyone",
      group: "settings",
      hidden: ({ document }) => !document?.passwordProtected,
      validation: (r) =>
        r.custom((password, { document }) =>
          document?.passwordProtected && !password?.trim()
            ? "A protected page needs a password"
            : true,
        ),
    }),
  ],
  // Not made with "New page": publicly readable, so never on the site
  validation: (r) =>
    r.custom((doc) =>
      !doc?._id ||
      doc._id
        .replace(/^(drafts|versions\.[^.]+)\./, "")
        .startsWith(PAGE_ID_PREFIX)
        ? true
        : "Make pages with “New page”: this one won't show on the site",
    ),
  orderings: [
    {
      title: "Place in the menu",
      name: "menu",
      by: [
        { field: "order", direction: "asc" },
        { field: "_createdAt", direction: "asc" },
      ],
    },
  ],
  preview: {
    select: {
      title: "title",
      slug: "slug.current",
      locked: "passwordProtected",
      inMenu: "showInMenu",
    },
    prepare: ({ title, slug, locked, inMenu }) => ({
      title: title || "Untitled",
      subtitle: `/${slug ?? ""}${inMenu === false ? " · not in the menu" : ""}${locked ? " · password protected" : ""}`,
    }),
  },
});
