"use client";

import { useTranslations } from "next-intl";

export type ActiveFilter = { key: string; label: string; remove: () => void };

// Right above the grid (desktop: from its second column): each filter in
// use ("Name ×", a click removes it; italic), then "Rensa filter" (removes
// them all); faded on hover. Nothing in use: nothing
export default function ActiveFilters({
  filters,
  onClear,
}: {
  filters: ActiveFilter[];
  onClear: () => void;
}) {
  const t = useTranslations("Filter");
  if (filters.length === 0) return null;
  return (
    <div className="flex flex-wrap items-baseline gap-x-5 -mx-3 px-5 lg:px-10 lg:pl-[calc(40px+(100%-16px)/4)] pb-5 font-baskervilleNeoText text-1 leading-6">
      {filters.map((f) => (
        <button
          key={f.key}
          type="button"
          onClick={f.remove}
          aria-label={t("removeFilter", { filter: f.label })}
          className="cursor-pointer italic transition-opacity hover:opacity-50"
        >
          {f.label} ×
        </button>
      ))}
      <button
        type="button"
        onClick={onClear}
        className="cursor-pointer transition-opacity hover:opacity-50"
      >
        {t("clearFilters")}
      </button>
    </div>
  );
}
