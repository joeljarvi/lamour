"use client";

import { useEffect, useRef, useState } from "react";
import { Section } from "./parts";

const SAMPLE = "L'Amour — La Mort, en tids skrift. ÅÄÖ åäö 0123456789";

const SIZES = ["text-1", "text-2", "text-4", "text-6"];
const FONTS = [
  "font-baskervilleNeoText",
  "font-baskervilleNeoText italic",
  "font-baskervilleNeoText font-bold",
  "font-baskervilleNeoDisplay",
  "font-baskervilleNeoDisplay italic",
];
const HANDS = "☞ ☜ ☝ ☟ ☚ ☛";

const COLORS = [
  "bg-primary",
  "bg-primary-foreground",
  "bg-secondary",
  "bg-secondary-foreground",
  "bg-foreground",
  "bg-background",
  "bg-muted",
  "bg-muted-foreground",
  "bg-accent",
  "bg-destructive",
  "bg-border",
  "bg-ring",
  "bg-dark-plum",
  "bg-dark-brown",
  "bg-dark-navy",
  "bg-dark-chocolate",
  "bg-rodvin",
  "bg-dark-grey",
  "bg-senap",
  "bg-aprikos",
  "bg-hot-pink",
  "bg-pink",
  "bg-apelsin",
  "bg-lappstift",
  "bg-lime",
  "bg-sky",
  "bg-pergament",
];

// What the browser makes of an element's classes, again as the window
// resizes (the sizes change with the screen)
function useComputed<T extends HTMLElement>(
  read: (style: CSSStyleDeclaration) => string,
) {
  const ref = useRef<T>(null);
  const [value, setValue] = useState("");
  const readRef = useRef(read);
  useEffect(() => {
    const update = () => {
      if (ref.current) setValue(readRef.current(getComputedStyle(ref.current)));
    };
    update();
    document.fonts?.ready.then(update);
    window.addEventListener("resize", update);
    return () => window.removeEventListener("resize", update);
  }, []);
  return [ref, value] as const;
}

const px = (value: string) => `${Math.round(parseFloat(value) * 10) / 10}px`;

function TypeRow({
  name,
  text = SAMPLE,
  base = "",
}: {
  name: string;
  text?: string;
  // Classes besides the one shown
  base?: string;
}) {
  const [ref, value] = useComputed<HTMLParagraphElement>((s) =>
    [
      px(s.fontSize),
      s.lineHeight === "normal" ? "normal" : px(s.lineHeight),
      s.letterSpacing === "normal" ? "" : `spacing ${px(s.letterSpacing)}`,
    ]
      .filter(Boolean)
      .join(" / "),
  );
  return (
    <div className="grid gap-x-3 gap-y-1 border-b border-neutral-200 py-3 lg:grid-cols-[16rem_1fr]">
      <p className="font-baskervilleNeoText text-1 text-neutral-500">
        {name}
        <br />
        {value}
      </p>
      <p ref={ref} className={`min-w-0 break-words ${base} ${name}`}>
        {text}
      </p>
    </div>
  );
}

function Swatch({ name }: { name: string }) {
  const [ref, value] = useComputed<HTMLDivElement>((s) => s.backgroundColor);
  return (
    <div className="flex flex-col gap-y-1 font-baskervilleNeoText text-1">
      <div ref={ref} className={`h-20 border border-neutral-200 ${name}`} />
      <p>{name.replace("bg-", "")}</p>
      <p className="break-words text-neutral-500">{value}</p>
    </div>
  );
}

const HEADING = "pb-3 font-baskervilleNeoText text-4";

export default function Type() {
  return (
    <>
      <Section id="type" title="Type">
        <div>
          <h3 className={HEADING}>Sizes</h3>
          {SIZES.map((name) => (
            <TypeRow key={name} name={name} base="font-baskervilleNeoText" />
          ))}
        </div>
        <div>
          <h3 className={HEADING}>Fonts</h3>
          {FONTS.map((name) => (
            <TypeRow key={name} name={name} base="text-4" />
          ))}
          <TypeRow
            name="font-baskervilleNeoDisplay"
            base="text-6"
            text={HANDS}
          />
        </div>
      </Section>
      <Section id="colors" title="Colors">
        <div className="grid grid-cols-2 gap-3 lg:grid-cols-6">
          {COLORS.map((name) => (
            <Swatch key={name} name={name} />
          ))}
        </div>
      </Section>
    </>
  );
}
