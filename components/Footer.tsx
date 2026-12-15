"use client";

import { useTranslations } from "next-intl";
import { Link, usePathname } from "@/i18n/navigation";
import DrunkToggle from "./DrunkToggle";
import { LanguageSettings } from "./NavSubmenu";

const LINK = "underline-offset-4 hover:underline";

// The bottom nav, the last thing on the page (scrolled down to), in a
// column: "Logga in", "Om LL", "Kassa", "Villkor" (the first and last have
// no pages yet: text until they do); below a gap the site's language and the
// drunk filter. Desktop: below the menu (as wide, its text 20px in), on the
// page's background and over the menu (z-90), so a long one goes under it
// (not on an issue's page, which covers this one)
function BottomNav({ over }: { over: boolean }) {
  const t = useTranslations("Nav");
  return (
    <div
      className={`flex w-full flex-col items-start gap-y-5 bg-background p-5 font-baskervilleNeoText text-2 text-foreground lg:w-[calc(var(--nav-room)-12px)] ${over ? "lg:relative lg:z-91" : ""}`}
    >
      <nav className="flex flex-col items-start">
        <span>{t("login")}</span>
        <Link href="/about" className={LINK}>
          {t("about")}
        </Link>
        <Link href="/checkout" className={LINK}>
          {t("toCheckout")}
        </Link>
        <span>{t("terms")}</span>
      </nav>
      <div className="flex flex-col items-start">
        <LanguageSettings />
        <DrunkToggle className="text-2" />
      </div>
    </div>
  );
}

// Site footer, at the bottom of every page but the articles': the bottom nav, in column 1
export default function Footer() {
  const pathname = usePathname();

  // Same pages LLNav hides on
  if (pathname.startsWith("/studio")) return null;
  // Nor on an article's page (a series' page has it)
  if (/^\/articles\/(?!series(\/|$))[^/]+/.test(pathname)) return null;

  return (
    <footer className="w-full bg-background">
      <BottomNav over={!pathname.startsWith("/shop/")} />
    </footer>
  );
}
