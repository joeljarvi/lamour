"use client";

import { createContext, useContext } from "react";
import type { HeadingFont } from "@/lib/headingFonts";

// The large titles' font, chosen in Site Settings (from the layout to
// OverlayTitle)
const HeadingFontContext = createContext<HeadingFont>("smallCaps");
// (A component of its own: the layout, on the server, can't use the
// context's Provider itself)
export function HeadingFontProvider({
  value,
  children,
}: {
  value: HeadingFont;
  children: React.ReactNode;
}) {
  return <HeadingFontContext value={value}>{children}</HeadingFontContext>;
}

export const useHeadingFont = () => useContext(HeadingFontContext);
