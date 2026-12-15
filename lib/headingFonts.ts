// The large titles' fonts to choose from in the CMS (Site Settings → "News
// heading font"), the first one unless set
export const HEADING_FONTS = [
  { value: "smallCaps", title: "Baskerville, small caps" },
  { value: "drunk", title: "Baskerville, drunk" },
  { value: "unifraktur", title: "UnifrakturMaguntia" },
] as const;
export type HeadingFont = (typeof HEADING_FONTS)[number]["value"];

export const headingFont = (value?: string | null): HeadingFont =>
  HEADING_FONTS.find((font) => font.value === value)?.value ?? "smallCaps";
