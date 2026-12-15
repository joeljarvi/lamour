import { clsx, type ClassValue } from "clsx"
import { extendTailwindMerge } from "tailwind-merge"

// tailwind-merge, taught the type scale's sizes (globals.css), so they're
// read as font sizes, not colours
const twMerge = extendTailwindMerge({
  extend: { theme: { text: ["1", "2", "4", "6"] } },
})

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}
