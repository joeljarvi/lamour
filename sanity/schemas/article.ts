import { defineField, defineType, type Rule } from "sanity";
import { blockquoteStyle } from "./blockquoteStyle";

// The body's contents (the main text and each language version): text
// with keys and footnotes, and images placed in it
const BODY_OF = [
  {
    type: "block",
    styles: [
      { title: "Normal", value: "normal" },
      { title: "Heading 1", value: "h1" },
      { title: "Heading 2", value: "h2" },
      { title: "Heading 3", value: "h3" },
      blockquoteStyle,
      { title: "Quote", value: "quote" },
      { title: "Preamble", value: "preamble" },
      { title: "Key", value: "key" },
      { title: "Name", value: "name" },
    ],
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
          fields: [{ name: "href", type: "url", title: "URL" }],
        },
        // A key on the marked words (they stay as they are in the
        // text): a named point (e.g. "Swedish translation" on the
        // first words of the Swedish version), listed by its name in
        // the article's menu (I, II…), each jumping to it
        {
          name: "sectionKey",
          type: "object",
          title: "Key",
          fields: [
            {
              name: "name",
              type: "string",
              title: "Name",
              description:
                "Shown in the article's menu, e.g. “Swedish translation”.",
              validation: (rule: Rule) => rule.required(),
            },
          ],
        },
        // A footnote on the marked words: numbered in the text (1, 2…
        // in order), the note itself in the article's menu
        {
          name: "footnote",
          type: "object",
          title: "Footnote",
          fields: [
            {
              name: "text",
              type: "text",
              title: "Note",
              rows: 3,
              validation: (rule: Rule) => rule.required(),
            },
          ],
        },
      ],
    },
  },
  // Images in the text: dropped or pasted into the editor, they're
  // uploaded and placed at that point
  {
    type: "image",
    title: "Image",
    options: { hotspot: true },
    fields: [
      defineField({
        name: "alt",
        title: "Alt / Caption",
        type: "string",
      }),
      // How the reader lays the image out
      defineField({
        name: "placement",
        title: "Placement",
        type: "string",
        options: {
          list: [
            {
              title: "Inline — small, in the text where it's placed",
              value: "inline",
            },
            {
              title:
                "Sticky — beside the text that follows it, staying in view while it's read",
              value: "sticky",
            },
            {
              title: "Wide — full width, between the text",
              value: "wide",
            },
          ],
          layout: "radio",
        },
        initialValue: "inline",
      }),
    ],
  },
];

// The colophon's contents (the main one and each language version): plain
// paragraphs, bold and italic, links
const COLOPHON_OF = [
  {
    type: "block",
    styles: [{ title: "Normal", value: "normal" }],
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
              // Web addresses and e-mail addresses (mailto:)
              validation: (rule: Rule) =>
                rule.uri({ scheme: ["http", "https", "mailto"] }),
            },
          ],
        },
      ],
    },
  },
];

// A language: Swedish, English or another (named in the field below it,
// shown only then)
const LANGUAGES = [
  { title: "Svenska", value: "sv" },
  { title: "English", value: "en" },
  { title: "Other", value: "other" },
];
function languageFields(name: string, title: string) {
  // "otherLanguage", "colophonOtherLanguage"
  const other =
    name === "language"
      ? "otherLanguage"
      : name.replace(/Language$/, "OtherLanguage");
  return [
    defineField({
      name,
      title,
      type: "string",
      options: { list: LANGUAGES, layout: "radio", direction: "horizontal" },
      initialValue: "sv",
    }),
    defineField({
      name: other,
      title: "Which language?",
      description: "E.g. “Ukrainian”.",
      type: "string",
      hidden: ({ parent }) => parent?.[name] !== "other",
    }),
  ];
}

export default defineType({
  name: "article",
  title: "Article",
  type: "document",
  fields: [
    defineField({
      name: "title",
      title: "Title",
      type: "string",
      validation: (r) => r.required(),
    }),
    defineField({
      name: "subtitle",
      title: "Subtitle",
      type: "string",
    }),
    defineField({
      name: "slug",
      title: "Slug",
      type: "slug",
      options: { source: "title" },
      validation: (r) => r.required(),
    }),
    defineField({
      name: "author",
      title: "Author",
      type: "reference",
      to: [{ type: "author" }],
      validation: (r) => r.required(),
    }),
    defineField({
      name: "issue",
      title: "Issue",
      type: "reference",
      to: [{ type: "issue" }],
    }),
    defineField({
      name: "series",
      title: "Series",
      type: "reference",
      to: [{ type: "series" }],
    }),
    // Its number in the series (1 for the first part…): the order on the
    // series' page and "Del 2/5" on the article. Empty: the publish date
    // decides
    defineField({
      name: "seriesPart",
      title: "Part in series",
      description:
        "Which number this article is in its series (1 = first). Leave empty to order by publish date.",
      type: "number",
      validation: (rule) => rule.integer().min(1),
      hidden: ({ document }) => !document?.series,
    }),
    defineField({
      name: "coverImage",
      title: "Cover Image",
      type: "image",
      options: { hotspot: true },
      fields: [
        defineField({
          name: "alt",
          title: "Alt / Caption",
          type: "string",
        }),
      ],
    }),
    // The main text's language
    ...languageFields("language", "Language"),
    defineField({
      name: "body",
      title: "Body",
      description:
        "Drag images straight into the text (or paste them) where they should appear — they show in that spot on the site.",
      type: "array",
      of: BODY_OF,
    }),
    // The same text in other languages (e.g. a poem in Swedish, with the
    // English and Ukrainian after it): each after the main text on the
    // site, under its language's name, listed in the menu's "Innehåll"
    defineField({
      name: "versions",
      title: "Other language versions",
      description:
        "The text in other languages (translations or the original), each shown after the main text under its language.",
      type: "array",
      of: [
        {
          type: "object",
          name: "bodyVersion",
          title: "Language version",
          fields: [
            ...languageFields("language", "Language"),
            defineField({
              name: "label",
              title: "Label (optional)",
              description:
                "Instead of the language's name, e.g. “Original” or “Swedish translation”.",
              type: "string",
            }),
            defineField({
              name: "body",
              title: "Body",
              type: "array",
              of: BODY_OF,
            }),
          ],
          preview: {
            select: {
              language: "language",
              other: "otherLanguage",
              label: "label",
            },
            prepare: ({ language, other, label }) => ({
              title:
                label ||
                (language === "other"
                  ? other || "Other"
                  : LANGUAGES.find((l) => l.value === language)?.title),
            }),
          },
        },
      ],
    }),
    // The colophon: translators, editors, notes, bios, links… shown in the
    // article page's menu under "Kolofon"
    defineField({
      name: "colophon",
      title: "Colophon",
      description:
        "Credits and notes (translators, editors, bios, links…), shown in the article's menu under “Kolofon”.",
      type: "array",
      of: COLOPHON_OF,
    }),
    // The colophon's language (e.g. English credits on a Swedish poem)
    ...languageFields("colophonLanguage", "Colophon language"),
    // The colophon in other languages (e.g. Swedish and English): the site
    // shows the one in its language (sv / en), else the main one
    defineField({
      name: "colophonVersions",
      title: "Colophon in other languages",
      description:
        "The colophon in other languages. The site shows the one in the visitor's language (Svenska / English), else the main colophon.",
      type: "array",
      of: [
        {
          type: "object",
          name: "colophonVersion",
          title: "Colophon version",
          fields: [
            ...languageFields("language", "Language"),
            defineField({
              name: "body",
              title: "Colophon",
              type: "array",
              of: COLOPHON_OF,
            }),
          ],
          preview: {
            select: { language: "language", other: "otherLanguage" },
            prepare: ({ language, other }) => ({
              title:
                language === "other"
                  ? other || "Other"
                  : LANGUAGES.find((l) => l.value === language)?.title,
            }),
          },
        },
      ],
    }),
    // The colour of the article's tile, its reader's top bar, hero and
    // footer; with none chosen, the site picks one in turn
    defineField({
      name: "color",
      title: "Color",
      type: "string",
      options: {
        list: [
          { title: "Red", value: "red" },
          { title: "Purple", value: "purple" },
          { title: "Green", value: "green" },
          { title: "Yellow", value: "yellow" },
          { title: "Pink", value: "pink" },
        ],
        layout: "radio",
        direction: "horizontal",
      },
    }),
    defineField({
      name: "category",
      title: "Category",
      type: "string",
      options: {
        list: [
          { title: "Article", value: "article" },
          { title: "Interview", value: "interview" },
          { title: "Poem", value: "poem" },
        ],
        layout: "radio",
      },
      initialValue: "article",
    }),
    defineField({
      name: "publishedAt",
      title: "Published At",
      type: "datetime",
    }),
  ],
});
