"use client";

import { useEffect, useState } from "react";
import { cn } from "@/lib/utils";
import { DRUNK_CHANGE, DRUNK_TOGGLE } from "@/lib/drunkEvents";

// "Drunk" as a checkbox (as the language settings': a bordered box, filled
// (bg-primary) while on; the text faded while off): turns the drunk filter
// (DrunkFilter) on and off
export default function DrunkToggle({ className }: { className?: string }) {
  const [on, setOn] = useState(false);
  useEffect(() => {
    // After hydration on purpose: the setting is only known in the browser
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setOn(document.documentElement.hasAttribute("data-drunk"));
    const changed = (e: Event) => setOn((e as CustomEvent<boolean>).detail);
    window.addEventListener(DRUNK_CHANGE, changed);
    return () => window.removeEventListener(DRUNK_CHANGE, changed);
  }, []);
  return (
    <label
      className={cn(
        "flex cursor-pointer items-baseline gap-x-2 font-baskervilleNeoText text-1 normal-case tracking-normal",
        className,
      )}
    >
      <input
        type="checkbox"
        checked={on}
        onChange={() => window.dispatchEvent(new Event(DRUNK_TOGGLE))}
        className="size-3 shrink-0 translate-y-px cursor-pointer appearance-none border border-current bg-transparent checked:bg-primary"
      />
      <span
        className={
          on ? undefined : "opacity-50 transition-opacity hover:opacity-100"
        }
      >
        Drunk
      </span>
    </label>
  );
}
