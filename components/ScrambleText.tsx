"use client";

import { useLayoutEffect, useRef, useState } from "react";

const SCRAMBLE_CHARS = ["L", "'", "A", "—", "M"];
// The narrow letters only turn into these, so the text stays about as wide
// (on mobile the navbar's loading texts just fit side by side)
const NARROW = /[fijlrst']/;
const NARROW_CHARS = ["L", "'"];
// The scrambled letters change this often (ms)
const TICK = 45;
// All of them scrambled this long (ms), growing or shrinking to the new
// text's length; then it settles from left to right, a letter every (ms)
const SCRAMBLE = 250;
const SETTLE = 18;

function scrambleChar(char: string) {
  if (char === " ") return char;
  const chars = NARROW.test(char) ? NARROW_CHARS : SCRAMBLE_CHARS;
  return chars[Math.floor(Math.random() * chars.length)];
}

// A text that scrambles (SCRAMBLE_CHARS) into the next one whenever `text`
// changes, and stays still in between. `appear`: scrambling in as it first
// appears too, after `delay` (ms). `again`: each time it turns true, the
// same text scrambles once more. At once for those who prefer reduced motion
export function ScrambleText({
  text,
  appear = false,
  again = false,
  delay = 0,
}: {
  text: string;
  appear?: boolean;
  again?: boolean;
  delay?: number;
}) {
  // What's on screen ("": nothing yet)
  const [shown, setShown] = useState(appear ? "" : text);
  const shownRef = useRef(shown);

  const wasAgain = useRef(again);
  useLayoutEffect(() => {
    const from = shownRef.current;
    const replay = again && !wasAgain.current;
    wasAgain.current = again;
    if (from === text && !replay) return;
    const show = (next: string) => {
      shownRef.current = next;
      setShown(next);
    };
    const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const start = performance.now() + (from ? 0 : delay);
    const fromLength = from.length || text.length;
    const tick = () => {
      const time = performance.now() - start;
      if (time < 0) return;
      const settled = Math.floor((time - SCRAMBLE) / SETTLE);
      if (still || settled >= text.length) {
        clearInterval(interval);
        show(text);
        return;
      }
      const length = Math.round(
        fromLength + (text.length - fromLength) * Math.min(1, time / SCRAMBLE),
      );
      show(
        Array.from({ length }, (_, i) =>
          i < settled ? text[i] : scrambleChar(text[i] ?? from[i] ?? "L"),
        ).join(""),
      );
    };
    const interval = setInterval(tick, TICK);
    tick();
    return () => clearInterval(interval);
  }, [text, delay, again]);

  return (
    <span className="relative whitespace-pre">
      <span className="sr-only">{text}</span>
      {/* Its place kept until it appears */}
      <span aria-hidden className={shown ? undefined : "invisible"}>
        {shown || text}
      </span>
    </span>
  );
}
