// The main pages: with the extended nav and the footer. Not those with a
// slug (an article's, a series', an issue's, a CMS page's…)
const MAIN_PAGES = [
  "/",
  "/articles",
  "/subscribe",
  "/about",
  "/checkout",
  "/checkout/return",
];
export const isMainPage = (pathname: string) => MAIN_PAGES.includes(pathname);
