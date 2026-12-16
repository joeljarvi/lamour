"use client";

import { useLayoutEffect } from "react";

// Whether the page that's showing is still getting itself ready (the checkout:
// Stripe's form), so the navbar's count waits for it (useNavProgress)
let busy = false;
const listeners = new Set<() => void>();
function setBusy(on: boolean) {
  if (busy === on) return;
  busy = on;
  listeners.forEach((l) => l());
}

export const isPageBusy = () => busy;

export function onPageBusy(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

// Says the page is busy while `on` (before it's painted, so before the
// navbar could be done)
export function usePageBusy(on: boolean) {
  useLayoutEffect(() => {
    setBusy(on);
    return () => setBusy(false);
  }, [on]);
}
