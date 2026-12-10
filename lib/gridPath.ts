// The shop's grid has an address of its own: "/affar" (Swedish "/sv/affar"),
// the home page scrolled past its hero. The server answers it with the home
// page (proxy.ts) and the site treats it as "/" (usePathname in
// i18n/navigation), so it's one and the same page at two places
export const GRID_PATH = "/affar";
// Where the grid starts on that page (GridAddress)
export const GRID_ID = "grid-top";

// Whether a path (with or without the language) is the grid's
export function isGridPath(path: string) {
  return /^(\/(sv|en))?\/affar\/?$/.test(path);
}
