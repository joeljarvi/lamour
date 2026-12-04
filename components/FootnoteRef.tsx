"use client";

import { FOOTNOTE_EVENT } from "@/lib/footnotes";

// A footnote's number in the text, raised: opens the note in the article's
// menu (FOOTNOTE_EVENT, with its key)
export default function FootnoteRef({ id, n }: { id: string; n: number }) {
  return (
    <sup className="ml-0.5 text-[0.65em] leading-none">
      <a
        id={`fnref-${id}`}
        href={`#fn-${id}`}
        onClick={(e) => {
          e.preventDefault();
          window.dispatchEvent(new CustomEvent(FOOTNOTE_EVENT, { detail: id }));
        }}
        className="cursor-pointer no-underline hover:underline"
      >
        {n}
      </a>
    </sup>
  );
}
