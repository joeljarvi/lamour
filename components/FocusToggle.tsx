"use client";

import { useEffect, useState } from "react";
import { useLocale } from "next-intl";

// Where the reading focus setting (on/off) is remembered
const FOCUS_KEY = "readerFocus";

// The article reader's focus switch, bottom left: "fokus:" and a
// checkbox, like the drunk filter's bottom right (DrunkFilter). Ticked
// (the default), the body text is grey except the lines from the middle
// of the screen down (ArticleReader's rule, via html[data-focus]);
// remembered in this browser
export default function FocusToggle() {
  const locale = useLocale();
  const [focus, setFocus] = useState(true);
  useEffect(() => {
    try {
      const saved = localStorage.getItem(FOCUS_KEY);
      // After hydration on purpose (the server can't read the browser's
      // storage), so the first render matches the server's
      // eslint-disable-next-line react-hooks/set-state-in-effect
      if (saved != null) setFocus(saved === "on");
    } catch {
      // No storage: on
    }
  }, []);
  useEffect(() => {
    const root = document.documentElement;
    root.toggleAttribute("data-focus", focus);
    try {
      localStorage.setItem(FOCUS_KEY, focus ? "on" : "off");
    } catch {
      // Not saved; it still works for this visit
    }
    return () => root.removeAttribute("data-focus");
  }, [focus]);

  return (
    <label className="font-baskervilleNeoText text-1 tracking-normal fixed left-[24px] bottom-[24px] z-80 flex h-12 cursor-pointer items-center justify-center gap-x-2 whitespace-nowrap bg-transparent px-6 text-foreground">
      {locale === "sv" ? "fokus:" : "focus:"}
      {/* A custom checkbox: a square (no rounding) with a thin border,
          filled when on. The real checkbox stays (invisible) for keyboards
          and screen readers; the square shows its focus */}
      <input
        type="checkbox"
        checked={focus}
        onChange={(e) => setFocus(e.target.checked)}
        className="peer sr-only"
      />
      <span
        aria-hidden
        className={`block size-[12px] rounded-none border transition-colors peer-focus-visible:outline peer-focus-visible:outline-1 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-foreground ${focus ? "bg-foreground border-foreground" : "bg-background border-foreground"}`}
      />
    </label>
  );
}
