"use client";

import { usePathname } from "@/i18n/navigation";

// Site footer, at the bottom of every page: just "L'Amour — La Mort",
// large (text-9), in columns 2–4 of the 12 on desktop (the links are in
// the nav and the fixed footer)
export default function Footer() {
  const pathname = usePathname();

  // Same pages LLNav hides on
  if (pathname.startsWith("/studio") || pathname.startsWith("/articles/"))
    return null;

  return (
    <footer className="w-full px-5 pt-5 pb-10 lg:h-[80vh] lg:px-10 lg:pt-10 bg-background lg:grid lg:grid-cols-4 lg:gap-x-10 lg:content-end">
      <span className="flex flex-col font-baskervilleNeoText text-[5rem] leading-none  lg:col-start-2 lg:col-span-3 ">
        L&apos;Amour — La Mort
      </span>
    </footer>
  );
}
