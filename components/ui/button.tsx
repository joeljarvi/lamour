import * as React from "react";
import { cva, type VariantProps } from "class-variance-authority";
import { Slot } from "radix-ui";

import { cn } from "@/lib/utils";

// The pill sizes' look (it wins over the variant's colours: the size's
// classes come after them): no rounding, no fill, the text in the
// primary colour; on hover (and while pressed, aria-pressed: a chosen
// toggle) filled with the primary colour, sweeping in from the left, the
// text the light secondary
// The fill is a primary-coloured band (a gradient of one colour) growing
// from the left edge to the full width (its background-size 0 → 100%)
export const PILL_LOOK =
  "rounded-none shadow-none bg-transparent text-primary bg-linear-to-r from-primary to-primary bg-no-repeat bg-left bg-[length:0%_100%] transition-[background-size,color] duration-300 ease-out hover:bg-[length:100%_100%] hover:text-secondary aria-pressed:bg-[length:100%_100%] aria-pressed:text-secondary";

const buttonVariants = cva(
  "cursor-pointer inline-flex items-center justify-center    w-full rounded-none  transition-all disabled:pointer-events-none whitespace-nowrap disabled:opacity-50 [&_svg]:pointer-events-none [&_svg:not([class*='size-'])]:size-4 shrink-0 [&_svg]:shrink-0 outline-none focus-visible:border-ring focus-visible:ring-ring/50 focus-visible:ring-[3px] aria-invalid:ring-destructive/20 dark:aria-invalid:ring-destructive/40 aria-invalid:border-destructive",
  {
    variants: {
      variant: {
        default:
          "bg-background text-foreground border border-foreground whitespace-nowrap justify-center",
        // shadcn's default button (dark fill, light text)
        primary:
          "bg-primary text-primary-foreground shadow-xs hover:bg-primary/90",
        secondary:
          "bg-secondary text-secondary-foreground hover:bg-secondary/80",
        link: " text-white    ",
        // Links: dark text, no fill or shadow
        Link: "w-auto bg-transparent text-foreground",
        // The menu's links: transparent, as tall as their text; the pointing
        // hand (☜) after the text on hover, keyboard focus and for the
        // current page (aria-current="page"), opening up its room. The hand
        // on the text's baseline (hidden with clip-path, as overflow would
        // move it), 6px from it when shown (2px margin + the size's 4px gap;
        // its negative margin takes back the gap while hidden)
        LLButtonLeft:
          "w-auto bg-transparent text-foreground after:content-['☜'] after:inline-block after:[clip-path:inset(0)] after:whitespace-nowrap after:font-baskervilleNeoDisplay after:text-[1em] after:leading-none after:w-0 after:-ml-1 after:opacity-0 after:transition-[width,margin,opacity] after:duration-300 after:ease-out hover:after:w-[0.98em] hover:after:ml-0.5 hover:after:opacity-100 focus-visible:after:w-[0.98em] focus-visible:after:ml-0.5 focus-visible:after:opacity-100 aria-[current=page]:after:w-[0.98em] aria-[current=page]:after:ml-0.5 aria-[current=page]:after:opacity-100",
        // The shop's and the articles' filters (GridFilters, ActiveFilters):
        // as wide as its column, a line on the left and one under it, what's
        // in it (a label and its "+") out to the sides. A choice in a list
        // (aria-pressed): no lines (see-through), moved 8px right when
        // hovered or chosen. Its size: below, with the default one
        filter:
          "bg-transparent text-foreground justify-between gap-x-3 text-left whitespace-normal aria-[pressed]:hover:pl-8 aria-[pressed=true]:pl-8",
      },
      size: {
        default:
          "h-14 lg:h-20   has-[>svg]:px-3  text-1 font-baskervilleNeoDisplay tracking-[48%] uppercase cursor-pointer ",
        // The type scale's smallest (text-1), capitals, wider spacing (as the
        // nav links)
        xs: "h-6 lg:h-9 px-3 font-baskervilleNeoText text-1 tracking-wider uppercase gap-1 rounded-none has-[>svg]:px-1.5 [&_svg:not([class*='size-'])]:size-3",
        // shadcn's sizes (default and large),
        // square-cornered, transparent until hover (PILL_LOOK)
        pill: `h-9 w-auto px-4 py-2 gap-2 has-[>svg]:px-3 text-2 font-medium ${PILL_LOOK}`,
        "pill-lg": `h-10 w-auto px-6 gap-2 has-[>svg]:px-4 text-2 font-medium ${PILL_LOOK}`,
        linkSize: "h-auto p-0",
      },
    },
    compoundVariants: [
      {
        variant: "filter",
        size: "default",
        class:
          // 40px tall (a name on two lines: taller)
          "h-auto lg:h-auto min-h-10 px-6 py-1.5 font-baskervilleNeoText text-2 tracking-normal normal-case",
      },
      // Pointing hand after the link, faded in on hover, on the active link
      // (aria-current="page") and on an open submenu toggle (aria-expanded="true").
      // Always rendered so its space is reserved and the label doesn't shift.
      {
        variant: "link",
        size: "xs",
        class:
          "after:content-['☜'] after:ml-2 after:font-baskervilleNeoDisplay after:opacity-0 after:transition-opacity after:duration-300 after:ease-out hover:after:opacity-100 focus-visible:after:opacity-100 aria-[current=page]:after:opacity-100 aria-expanded:after:opacity-100",
      },
    ],
    defaultVariants: {
      variant: "default",
      size: "default",
    },
  },
);

function Button({
  className,
  variant = "default",
  size = "default",
  asChild = false,
  ...props
}: React.ComponentProps<"button"> &
  VariantProps<typeof buttonVariants> & {
    asChild?: boolean;
  }) {
  const Comp = asChild ? Slot.Root : "button";

  return (
    <Comp
      data-slot="button"
      data-variant={variant}
      data-size={size}
      className={cn(buttonVariants({ variant, size, className }))}
      {...props}
    />
  );
}

export { Button, buttonVariants };
