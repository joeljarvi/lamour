"use client";

import { useSyncExternalStore } from "react";

// The article reader's focus (ArticleReader: the text dark in the lower half
// of the screen, faded and a little blurred above it), on or off: chosen in
// "Inställningar" on an article's page. Always off at first: kept from one
// article to the next, but not once the site is loaded anew
let focus = false;
const listeners = new Set<() => void>();

export function setReaderFocus(on: boolean) {
  focus = on;
  listeners.forEach((l) => l());
}

export function useReaderFocusOn() {
  return useSyncExternalStore(
    (listener) => {
      listeners.add(listener);
      return () => {
        listeners.delete(listener);
      };
    },
    () => focus,
    () => false,
  );
}
