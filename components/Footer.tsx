"use client";

import { useTranslations } from "next-intl";
import { usePathname } from "@/i18n/navigation";
import { isMainPage } from "@/lib/mainPages";
import DrunkToggle from "./DrunkToggle";

// The footer, at the end of the main pages: "Villkor" (no page yet: text
// until it has one) and the drunk filter; desktop: starting where the grids
// do (--nav-room)
export default function Footer() {
  const t = useTranslations("Nav");
  if (!isMainPage(usePathname())) return null;
  return (
    <footer className="mt-auto flex flex-col items-start p-5 font-baskervilleNeoText text-2 lg:pr-10 lg:pl-(--nav-room)">
      <span>{t("terms")}</span>
      <DrunkToggle className="text-2" />
    </footer>
  );
}
