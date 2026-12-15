"use client";

import { useTranslations } from "next-intl";
import { Link } from "@/i18n/navigation";
import { LanguageSettings } from "./NavSubmenu";

const LINK = "underline-offset-4 hover:underline";

// The extended nav, in a column: "Om LL", "Kassa", "Logga in" (no page yet:
// text until it has one); below a gap the site's language. Desktop: at the
// bottom of the vertical menu; mobile: at the bottom of the menu that fills
// the screen (LLNav)
export default function ExtendedNav() {
  const t = useTranslations("Nav");
  return (
    <>
      <nav className="flex flex-col items-start">
        <Link href="/about" className={LINK}>
          {t("about")}
        </Link>
        <Link href="/checkout" className={LINK}>
          {t("toCheckout")}
        </Link>
        <span>{t("login")}</span>
      </nav>
      <LanguageSettings />
    </>
  );
}
