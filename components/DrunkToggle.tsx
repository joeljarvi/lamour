"use client";

import { useEffect, useState } from "react";
import { Button } from "./ui/button";
import { cn } from "@/lib/utils";
import { NAV_SIZE } from "./filterBarStyles";
import { DRUNK_CHANGE, DRUNK_TOGGLE } from "@/lib/drunkEvents";

// "Drunk" as a filter button (the filter rows' look: normal case, upright,
// italic on hover and while on): turns the drunk filter (DrunkFilter) on
// and off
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
    <Button
      variant="Link"
      size="xs"
      aria-pressed={on}
      onClick={() => window.dispatchEvent(new Event(DRUNK_TOGGLE))}
      className={cn(
        NAV_SIZE,
        "px-0 lg:px-0 normal-case lg:normal-case tracking-normal lg:tracking-normal not-italic hover:italic aria-pressed:italic",
        className,
      )}
    >
      Drunk
    </Button>
  );
}
