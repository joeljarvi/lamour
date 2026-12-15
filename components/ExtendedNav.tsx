"use client";

import { useTranslations } from "next-intl";
import { Link } from "@/i18n/navigation";

const LINK = "underline-offset-4 hover:underline";

// The extended nav, in a column: "Om LL", "Kassa"; right below the main menu
// and the current page's submenu, on desktop and in the mobile menu (LLNav).
// The site's language is on its own at the bottom (LanguageSettings)
export default function ExtendedNav() {
  const t = useTranslations("Nav");
  return (
    <div className="flex flex-col items-start">
      <Link href="/about" className={LINK}>
        {t("about")}
      </Link>
      <Link href="/checkout" className={LINK}>
        {t("toCheckout")}
      </Link>
    </div>
  );
}
