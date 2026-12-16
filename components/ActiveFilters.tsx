"use client";

import { useTranslations } from "next-intl";
import { Button } from "./ui/button";
import { FILTER_ROW } from "./filterBarStyles";

export type ActiveFilter = { key: string; label: string; remove: () => void };

// Below the filters (in their FilterBar): each filter in use ("Name  ×", a
// click removes it), then "Rensa filter" (removes them all), each as the
// filters' own buttons (variant="filter"), a column wide. Nothing in use:
// nothing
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
    <div className="flex flex-col">
      {filters.map((f) => (
        <Button
          key={f.key}
          type="button"
          variant="filter"
          onClick={f.remove}
          aria-label={t("removeFilter", { filter: f.label })}
          className={`${FILTER_ROW} hover:opacity-50`}
        >
          <span className="min-w-0 truncate">{f.label}</span>
          <span aria-hidden>×</span>
        </Button>
      ))}
      <Button
        type="button"
        variant="filter"
        onClick={onClear}
        className={`${FILTER_ROW} hover:opacity-50`}
      >
        {t("clearFilters")}
      </Button>
    </div>
  );
}
