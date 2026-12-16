"use client";

import { useEffect, useState } from "react";
import { cn } from "@/lib/utils";
import { DRUNK_CHANGE, DRUNK_TOGGLE } from "@/lib/drunkEvents";

// Whether the drunk filter (DrunkFilter) is on
export function useDrunk() {
  const [on, setOn] = useState(false);
  useEffect(() => {
    // After hydration on purpose: the setting is only known in the browser
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setOn(document.documentElement.hasAttribute("data-drunk"));
    const changed = (e: Event) => setOn((e as CustomEvent<boolean>).detail);
    window.addEventListener(DRUNK_CHANGE, changed);
    return () => window.removeEventListener(DRUNK_CHANGE, changed);
  }, []);
  return on;
}

// "Drunk", a text button (faded while off, full strength while on): turns
// the drunk filter (DrunkFilter) on and off
export default function DrunkToggle({ className }: { className?: string }) {
  const on = useDrunk();
  return (
    <button
      type="button"
      aria-pressed={on}
      onClick={() => window.dispatchEvent(new Event(DRUNK_TOGGLE))}
      className={cn(
        "cursor-pointer text-left font-baskervilleNeoText text-1 normal-case tracking-normal",
        !on && "opacity-50 transition-opacity hover:opacity-100",
        className,
      )}
    >
      Drunk
    </button>
  );
}
