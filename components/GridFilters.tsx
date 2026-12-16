"use client";

import { useEffect, useRef, useState } from "react";
import { useTranslations } from "next-intl";
import { COVER_SIZES, setCoverSize, useCoverSize } from "@/lib/coverSize";
import { DRUNK_TOGGLE } from "@/lib/drunkEvents";
import { LANGUAGES, useLanguageFilter } from "@/lib/languageFilter";
import { useUserScroll } from "@/lib/useUserScroll";
import { cn } from "@/lib/utils";
import { setReaderFocus, useReaderFocusOn } from "@/lib/readerFocus";
import { useDrunk } from "./DrunkToggle";
import { HAND_LINK } from "./ExtendedNav";
import { Button, buttonVariants } from "./ui/button";
import { CrossIcon, FILTER_ROW, SCROLL_LIST } from "./filterBarStyles";

// The filters, those in use below them (GridFilters, ActiveFilters), one under
// the other, no room between them, 24px below the top bar: desktop on the page's columns 19-24,
// under "Korg" (its text in line with it; "Filter" level with the menu's
// first link), mobile the full width. Fixed
// to the screen, as the menu, the grid scrolling by under it
// An article's page (`reader`): the settings only; on mobile at the top of
// the page, scrolling away with it, so it's not over the text
export function FilterBar({
  reader = false,
  children,
}: {
  reader?: boolean;
  children?: React.ReactNode;
}) {
  return (
    <div
      className={cn(
        "cart-yields inset-x-0 top-20 z-40 flex flex-col lg:fixed lg:top-22 lg:left-auto lg:w-[calc(var(--cols-6)+3rem)]",
        reader ? "absolute" : "fixed",
      )}
    >
      <GridSettings reader={reader} />
      {children}
    </div>
  );
}

// A setting with its choices in a row at the far right ("Storlek  S M L"), the
// chosen one in bold
function Choice({
  label,
  options,
}: {
  label: string;
  options: { key: string; label: string; on: boolean; pick: () => void }[];
}) {
  return (
    <div
      role="group"
      aria-label={label}
      className={cn(
        buttonVariants({ variant: "filter" }),
        FILTER_ROW,
        "cursor-default",
      )}
    >
      <span>{label}</span>
      <span className="flex gap-x-3">
        {options.map((option) => (
          <button
            key={option.key}
            type="button"
            aria-pressed={option.on}
            onClick={option.pick}
            className={cn(
              "cursor-pointer transition-opacity hover:opacity-50",
              option.on && "font-bold",
            )}
          >
            {option.label}
          </button>
        ))}
      </span>
    </div>
  );
}

// "Inställningar  +", above the filters, and on its own on an article's page
// (`reader`): the covers' size, the reader's focus (there only) and the
// drunk filter (DrunkFilter), closed at first
function GridSettings({ reader = false }: { reader?: boolean }) {
  const t = useTranslations("Nav");
  const [shown, setShown] = useState(false);
  const size = useCoverSize();
  const focus = useReaderFocusOn();
  // An article's page: folded away as the reader scrolls
  useUserScroll(reader && shown, () => setShown(false));
  const drunk = useDrunk();
  return (
    <div className="flex flex-col">
      <Button
        type="button"
        variant="filter"
        onClick={() => setShown((v) => !v)}
        aria-expanded={shown}
        className={FILTER_ROW}
      >
        <span>{t("submenuSettings")}</span>
        <span aria-hidden>{shown ? "−" : "+"}</span>
      </Button>
      {shown && (
        <div className="flex flex-col py-3 pl-3">
          {/* How large the covers and the heroes' images are */}
          <Choice
            label={t("size")}
            options={COVER_SIZES.map((s) => ({
              key: s,
              label: s.toUpperCase(),
              on: s === size,
              pick: () => setCoverSize(s),
            }))}
          />
          {/* An article's page: the reader's focus, on or off */}
          {reader && (
            <Choice
              label={t("focus")}
              options={[true, false].map((on) => ({
                key: String(on),
                label: t(on ? "on" : "off"),
                on: on === focus,
                pick: () => setReaderFocus(on),
              }))}
            />
          )}
          {/* A pointing hand (☜) at the far right on hover and while it's on,
              as the menu's links without a submenu */}
          <button
            type="button"
            aria-pressed={drunk}
            onClick={() => window.dispatchEvent(new Event(DRUNK_TOGGLE))}
            className={cn(
              HAND_LINK,
              "min-h-8 cursor-pointer items-center px-6 text-left font-baskervilleNeoText text-2 lg:min-h-0",
            )}
          >
            Drunk
          </button>
        </div>
      )}
    </div>
  );
}

// One of the lists: its button ("Medverkande  +"), the list opening under it,
// 12px in, moving what's below down
function FilterList({
  label,
  open,
  onToggle,
  options,
}: {
  label: string;
  open: boolean;
  onToggle: () => void;
  options: { key: string; label: string; on: boolean; pick: () => void }[];
}) {
  return (
    <div>
      <Button
        type="button"
        variant="filter"
        onClick={onToggle}
        aria-expanded={open}
        className={FILTER_ROW}
      >
        <span>{label}</span>
        <span aria-hidden>{open ? "−" : "+"}</span>
      </Button>
      {open && (
        <ul
          // Scrolls on its own, the page staying (Lenis)
          data-lenis-prevent
          className={`flex list-none flex-col overscroll-contain pl-3 ${SCROLL_LIST}`}
        >
          {options.map((option) => (
            <li key={option.key}>
              <Button
                type="button"
                variant="filter"
                aria-pressed={option.on}
                onClick={option.pick}
                className={FILTER_ROW}
              >
                {option.label}
              </Button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

// "Filter  +", opening and closing the filters below it: the search, the names (the shop's contributors, the
// articles' authors) and the language
export default function GridFilters({
  namesLabel,
  names,
  chosen,
  onName,
  query,
  setQuery,
}: {
  namesLabel: string;
  names: string[];
  chosen: string[];
  onName: (name: string) => void;
  query: string;
  setQuery: (query: string) => void;
}) {
  const t = useTranslations("Filter");
  const { choice, choose } = useLanguageFilter();
  // The filters themselves, closed at first
  const [shown, setShown] = useState(false);
  // The open list, one at a time
  const [open, setOpen] = useState<"names" | "language" | null>(null);
  const toggle = (list: "names" | "language") =>
    setOpen((o) => (o === list ? null : list));
  const ref = useRef<HTMLDivElement>(null);
  // Closed by a click beside it, or Escape
  useEffect(() => {
    if (!open) return;
    const onDown = (e: PointerEvent) => {
      if (!ref.current?.contains(e.target as Node)) setOpen(null);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(null);
    };
    document.addEventListener("pointerdown", onDown);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("pointerdown", onDown);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  return (
    <div ref={ref} className="flex flex-col">
      <Button
        type="button"
        variant="filter"
        onClick={() => {
          setShown((v) => !v);
          setOpen(null);
        }}
        aria-expanded={shown}
        className={FILTER_ROW}
      >
        <span>{t("filterButton")}</span>
        <span aria-hidden>{shown ? "−" : "+"}</span>
      </Button>
      {shown && (
        // 12px in on the left, as the menu's submenus, every "+" in line
        <div className="flex flex-col py-3 pl-3">
          {/* "Sök...": typed in right there; a cross empties it */}
          <div className="relative">
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              onFocus={() => setOpen(null)}
              onKeyDown={(e) => {
                if (e.key === "Escape") setQuery("");
              }}
              placeholder={`${t("search")}...`}
              aria-label={t("search")}
              // Looks as the buttons
              className={cn(
                buttonVariants({ variant: "filter" }),
                FILTER_ROW,
                "peer block cursor-text pr-12 placeholder:text-foreground focus:placeholder:opacity-50 focus-visible:ring-0 [&::-webkit-search-cancel-button]:hidden",
              )}
            />
            <button
              type="button"
              onClick={() => setQuery("")}
              aria-label={t("clearSearch")}
              className="absolute top-1/2 right-6 hidden size-4 -translate-y-1/2 cursor-pointer items-center justify-center text-primary hover:opacity-60 peer-[:not(:placeholder-shown)]:flex"
            >
              <CrossIcon />
            </button>
          </div>
          <FilterList
            label={namesLabel}
            open={open === "names"}
            onToggle={() => toggle("names")}
            options={names.map((name) => ({
              key: name,
              label: name,
              on: chosen.includes(name),
              pick: () => onName(name),
            }))}
          />
          <FilterList
            label={t("language")}
            open={open === "language"}
            onToggle={() => toggle("language")}
            options={(["all", ...LANGUAGES] as const).map((option) => ({
              key: option,
              label:
                option === "all"
                  ? t("allLanguagesOption")
                  : t("languageName", { language: option }),
              on: option === choice,
              pick: () => {
                choose(option);
                setOpen(null);
              },
            }))}
          />
        </div>
      )}
    </div>
  );
}
