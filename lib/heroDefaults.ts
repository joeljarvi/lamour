// The hero pages' built-in texts: what the Hero Pages document in Sanity is
// filled in with from the start (sanity/schemas/heroPages.ts), and what the
// site shows until it's published

export type HeroPageKey = "shop" | "articles" | "subscribe";

// The pages' paths
export const HERO_PATHS: Record<string, HeroPageKey> = {
  "/": "shop",
  "/articles": "articles",
  "/subscribe": "subscribe",
};

// One page's hero, as set in Sanity. The English texts: the Swedish ones in
// their place when empty
export type HeroPageSettings = {
  show?: boolean;
  header?: string;
  headerEn?: string;
  text?: string;
  textEn?: string;
  heroText?: string;
  heroTextEn?: string;
};

// In a hero text: the newest issue's number and title ("22-23 DRUNK")
export const ISSUE_TOKEN = "{nummer}";
// And the newest article's title
export const ARTICLE_TOKEN = "{artikel}";

export const HERO_DEFAULTS: Record<HeroPageKey, HeroPageSettings> = {
  shop: {
    show: true,
    header: "En tids skrift",
    heroText: `Nytt nummer ute nu: ${ISSUE_TOKEN}`,
    heroTextEn: `New issue out now: ${ISSUE_TOKEN}`,
  },
  articles: {
    show: false,
    header: "En tids skrift",
    text: "Läs utvalda texter från tidigare nummer. Ibland exklusiva för hemsidan",
    heroText: "Artiklar",
    heroTextEn: "Articles",
  },
  subscribe: {
    show: true,
    header: "En tids skrift",
    text: "Sedan 2017 har vi samlat ung litteratur under ett skevt konsthistoriskt paraply och publicerat över hundra författare och konstnärer i början, mitten, och slutet av sina karriärer. Målet? Att ge skimret av ett samlad förtrupp. Att historisera allt nu. En tids skrift av text och bild.",
    heroText: "Prenumerera",
    heroTextEn: "Subscribe",
  },
};
