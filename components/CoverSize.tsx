"use client";

import { useLayoutEffect } from "react";
import { useCoverSize } from "@/lib/coverSize";

// Marks the page with the chosen size of the covers (html[data-cover-size]:
// globals.css), before it's painted
export default function CoverSize() {
  const size = useCoverSize();
  useLayoutEffect(() => {
    document.documentElement.dataset.coverSize = size;
  }, [size]);
  return null;
}
