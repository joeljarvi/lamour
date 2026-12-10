import { defineField, defineType } from "sanity";
import {
  ARTICLE_TOKEN,
  HERO_DEFAULTS,
  ISSUE_TOKEN,
  type HeroPageKey,
} from "../../lib/heroDefaults";

// One page's hero: on or off, and its texts (Swedish, and English: the
// Swedish ones on the English site when empty)
const heroPage = (name: HeroPageKey, title: string) => {
  // The texts only while the hero is on
  const hidden = ({ parent }: { parent?: { show?: boolean } }) => !parent?.show;
  return defineField({
    name,
    title,
    type: "object",
    group: name,
    initialValue: HERO_DEFAULTS[name],
    fields: [
      defineField({
        name: "show",
        title: "Show hero page",
        type: "boolean",
        description:
          "On: the page opens with a full screen with the texts below. Off: it starts with its content right away",
      }),
      defineField({
        name: "header",
        title: "Header",
        type: "string",
        description: "The small heading in the middle of the screen",
        hidden,
      }),
      defineField({
        name: "text",
        title: "Text",
        type: "text",
        rows: 4,
        description: "The small text below the header",
        hidden,
      }),
      defineField({
        name: "heroText",
        title: "Hero text",
        type: "string",
        description: `The big pink text over the screen. Write ${ISSUE_TOKEN} where the newest issue's number and title should be, ${ARTICLE_TOKEN} where the newest article's title should be`,
        hidden,
      }),
      defineField({
        name: "headerEn",
        title: "Header (English)",
        type: "string",
        description: "The English site's (the one above if empty)",
        fieldset: "english",
        hidden,
      }),
      defineField({
        name: "textEn",
        title: "Text (English)",
        type: "text",
        rows: 4,
        fieldset: "english",
        hidden,
      }),
      defineField({
        name: "heroTextEn",
        title: "Hero text (English)",
        type: "string",
        fieldset: "english",
        hidden,
      }),
    ],
    fieldsets: [
      {
        name: "english",
        title: "English",
        options: { collapsible: true, collapsed: true },
      },
    ],
  });
};

// The first screen of the home page (the shop), the articles page and the
// subscribe page: a tab each. A text left empty isn't shown
export default defineType({
  name: "heroPages",
  title: "Hero Pages",
  type: "document",
  groups: [
    { name: "shop", title: "Shop / Home page", default: true },
    { name: "articles", title: "Articles page" },
    { name: "subscribe", title: "Subscribe page" },
  ],
  fields: [
    heroPage("shop", "Shop / Home page"),
    heroPage("articles", "Articles page"),
    heroPage("subscribe", "Subscribe page"),
  ],
  preview: { prepare: () => ({ title: "Hero Pages" }) },
});
