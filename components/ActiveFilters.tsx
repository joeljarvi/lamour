"use client";

import { useTranslations } from "next-intl";
import { LINK } from "./ArticlesSubmenu";

export type ActiveFilter = { key: string; label: string; remove: () => void };

// Above the grid, 40px over its covers (desktop: from its second column):
// each filter in use ("Name ×", a click removes it), then "Rensa filter"
// (removes them all); styled as the menu's list items (text-2, moving right
// on hover). `gap`: the room below it, with the parent's 12px gap (and the
// shop grid's own 20px top padding) making 40px. Nothing in use: nothing
export default function ActiveFilters({
  filters,
  onClear,
  gap = "pb-7",
}: {
  filters: ActiveFilter[];
  onClear: () => void;
  gap?: string;
}) {
  const t = useTranslations("Filter");
  if (filters.length === 0) return null;
  return (
    <div className={`flex flex-wrap items-baseline gap-x-5 -mx-3 px-5 lg:px-10 lg:pl-(--nav-room) ${gap} font-baskervilleNeoText text-2`}>
      {filters.map((f) => (
        <button
          key={f.key}
          type="button"
          onClick={f.remove}
          aria-label={t("removeFilter", { filter: f.label })}
          className={`cursor-pointer text-left ${LINK}`}
        >
          {f.label} ×
        </button>
      ))}
      <button
        type="button"
        onClick={onClear}
        className={`cursor-pointer text-left ${LINK}`}
      >
        {t("clearFilters")}
      </button>
    </div>
  );
}
