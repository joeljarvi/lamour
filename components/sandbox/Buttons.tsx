"use client";

import type { ComponentProps } from "react";
import { Button } from "@/components/ui/button";
import DrunkToggle from "@/components/DrunkToggle";
import { Section, Specimen } from "./parts";

type ButtonProps = ComponentProps<typeof Button>;
type Variant = NonNullable<ButtonProps["variant"]>;
type Size = NonNullable<ButtonProps["size"]>;

// Records, not lists: one added to ui/button and missing here is a type
// error
const VARIANTS = Object.keys({
  default: 1,
  primary: 1,
  secondary: 1,
  link: 1,
  Link: 1,
  LLButtonLeft: 1,
  filter: 1,
} satisfies Record<Variant, 1>) as Variant[];
const SIZES = Object.keys({
  default: 1,
  xs: 1,
  pill: 1,
  "pill-lg": 1,
  linkSize: 1,
} satisfies Record<Size, 1>) as Size[];

const GRID = "grid grid-cols-2 items-end gap-x-3 gap-y-3 lg:grid-cols-4";

export default function Buttons() {
  return (
    <Section id="buttons" title="Buttons">
      {VARIANTS.map((variant) => (
        <Specimen
          key={variant}
          name={`Button variant="${variant}"`}
          note={variant === "link" ? "white text, for dark backgrounds" : ""}
          dark={variant === "link"}
          className={`${GRID} ${variant === "link" ? "p-3" : ""}`}
        >
          {SIZES.map((size) => (
            <div key={size} className="flex min-w-0 flex-col items-start gap-1">
              <span className="font-baskervilleNeoText text-1 opacity-50">
                {size}
              </span>
              <div className="w-full overflow-x-auto p-1 scrollbar-none">
                <Button variant={variant} size={size}>
                  Köp nu
                </Button>
              </div>
            </div>
          ))}
        </Specimen>
      ))}
      <Specimen name="Button: states" className={GRID}>
        <Button>Default</Button>
        <Button disabled>Disabled</Button>
        <Button size="pill" aria-pressed>
          Pressed (pill)
        </Button>
        <Button variant="LLButtonLeft" size="xs" aria-current="page">
          Current page
        </Button>
      </Specimen>
      <Specimen name="DrunkToggle" note="turns the filter on for the site">
        <DrunkToggle />
      </Specimen>
    </Section>
  );
}
