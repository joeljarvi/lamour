"use client";

import { useTranslations } from "next-intl";
import { Link, usePathname } from "@/i18n/navigation";
import type { NavPage } from "@/lib/sanity/pages";
import { LanguageSettings } from "./NavSubmenu";

// The menu's full width, a pointing hand (☜) at its far right, where the main
// links have their "+": on hover, keyboard focus and for the current page
// (or, a button, while it's on)
export const HAND_LINK =
  "flex w-full items-baseline justify-between gap-x-3 after:content-['☜'] after:font-baskervilleNeoDisplay after:leading-none after:opacity-0 after:transition-opacity after:duration-300 hover:after:opacity-100 focus-visible:after:opacity-100 aria-[current=page]:after:opacity-100 aria-[pressed=true]:after:opacity-100";

// The extended nav, in a column: the pages made in the CMS, then "Om LL"
// and the site's other language ("EN" / "SWE"); right below the main menu and
// the current page's submenu, on desktop and in the mobile menu (LLNav)
export default function ExtendedNav({ pages }: { pages: NavPage[] }) {
  const t = useTranslations("Nav");
  const pathname = usePathname();
  return (
    <div className="flex w-full flex-col items-stretch">
      {pages.map(({ href, title }) => (
        <Link
          key={href}
          href={href}
          aria-current={pathname === href ? "page" : undefined}
          className={HAND_LINK}
        >
          {title}
        </Link>
      ))}
      <Link
        href="/about"
        aria-current={pathname === "/about" ? "page" : undefined}
        className={HAND_LINK}>
        {t("about")}
      </Link>
      <LanguageSettings className={HAND_LINK} />
    </div>
  );
}
