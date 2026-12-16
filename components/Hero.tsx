import { cn } from "@/lib/utils";
import GridHero from "./GridHero";

// A longer text in a hero (`children`): justified, words hyphenated so the
// gaps between them stay small; a text shorter than a line stays centred
export const HERO_TEXT = "whitespace-pre-line text-justify hyphens-auto";

// The hero of an article (ArticleReader), a series (SeriesPageClient), the
// about, the subscribe and the checkout page (lib/siteSettings): the image, under it `tag` (an article's series), the
// title in bold and the text (an article's author), centred, in the middle of
// the screen (taller if it doesn't fit)
export default function Hero({
  title,
  subtitle,
  tag,
  image,
  pinned = false,
  wideText = false,
  children,
}: {
  title: string;
  // After the title, in italics
  subtitle?: string;
  // Above the title
  tag?: React.ReactNode;
  image?: { asset?: unknown; alt?: string } | null;
  // Pinned for a whole screen of scrolling (the empty box after it), then
  // scrolling away, what's below the hero after it
  pinned?: boolean;
  // Mobile: the title and the text the full width, not as wide as the image
  wideText?: boolean;
  // Right below the title
  children?: React.ReactNode;
}) {
  return (
    <div>
      <div
        className={cn(
          "flex min-h-dvh flex-col justify-center",
          pinned && "sticky top-0",
        )}
      >
        <GridHero
          // The tag, the title and the text together
          stacked
          // Desktop: on the page's 24 columns (24px in and apart); the image
          // in cols 11–14 (or the size chosen in "Inställningar":
          // hero-image in globals.css), the rest centred under it (12px down), in cols 10–15,
          // all text-2. Mobile: in cols 2–3 of 4
          className="h-auto! overflow-visible!"
          gridClassName="py-0! lg:grid-cols-24! lg:gap-x-6! lg:gap-y-3! px-6! lg:grid-rows-[auto_auto]!"
          imageAt="hero-image lg:row-start-1! lg:row-span-1!"
          titleCellAt={`${wideText ? "" : "max-lg:col-start-2! max-lg:col-span-2!"} lg:col-start-10 lg:col-span-6 lg:row-start-2 lg:self-start gap-0! text-center items-center`}
          titleClassName="text-2"
          tagClassName="text-2"
          bylineClassName="text-2"
          tag={tag}
          title={
            <>
              <span className="font-bold">{title}</span>
              {subtitle && (
                <>
                  {" — "}
                  <span className="italic">{subtitle}</span>
                </>
              )}
            </>
          }
          byline={children}
          image={image}
          alt={title}
        />
      </div>
      {pinned && <div aria-hidden className="h-dvh" />}
    </div>
  );
}
