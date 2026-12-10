import { createNavigation } from "next-intl/navigation";
import { GRID_PATH, isGridPath } from "@/lib/gridPath";
import { routing } from "./routing";

// Locale-aware replacements for next/link and next/navigation
const navigation = createNavigation(routing);
export const { Link, redirect, useRouter, getPathname } = navigation;

// The page's path, without the language. The shop's grid ("/affar") is the
// home page, scrolled down: "/" there too
export function usePathname() {
  const pathname = navigation.usePathname();
  return isGridPath(pathname) ? "/" : pathname;
}

// Where going back to the shop's grid leads: past the hero, right at the
// grid (GridAddress scrolls there, so not Next: scroll false)
export const TO_GRID = [GRID_PATH, { scroll: false }] as const;
