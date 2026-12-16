import { PortableText, PortableTextComponents } from "@portabletext/react";
import { collectFootnotes } from "@/lib/footnotes";
import FootnoteRef from "./FootnoteRef";
import Image from "next/image";
import { urlFor } from "@/lib/sanity/image";
import { cn } from "@/lib/utils";

// An image's width and height, read from its asset reference
// ("image-<id>-<width>x<height>-<format>"); null if it can't be read
function imageSize(value: any): { width: number; height: number } | null {
  const match = value?.asset?._ref?.match(/-(\d+)x(\d+)-/);
  return match ? { width: Number(match[1]), height: Number(match[2]) } : null;
}

// In the articles: an image (and its caption) as wide as the cover. Desktop:
// six of the page's 24 columns (in the middle of the text, so columns 10–15;
// a sticky one beside it, in 19–24); mobile: two of 4 (20px in, 12px apart)
const IMAGE_COLUMNS =
  "max-w-[calc((var(--page-w,100vw)-76px)/2+12px)] lg:max-w-(--cols-6)";
const IMAGE_SIZES = "(min-width: 1024px) 25vw, 50vw";

// An image block from the body, with its caption (the image's alt text)
// under it. With `innerClassName`, the image and caption sit in their own
// box inside the figure (e.g. one that sticks while the figure scrolls).
// The image fills its box's width, at most a screen tall; scaled down to
// fit, it sits centred in its box. The caption below it, full width
function BodyImage({
  value,
  className = "",
  innerClassName,
  imageClassName = "",
  wide = false,
  narrow = false,
  sizes,
}: {
  value: any;
  className?: string;
  innerClassName?: string;
  // Extra classes for the image (e.g. a tighter height limit)
  imageClassName?: string;
  wide?: boolean;
  // At most as wide as the cover (IMAGE_COLUMNS), the caption too
  narrow?: boolean;
  sizes?: string;
}) {
  const content = (
    <>
      <Image
        src={urlFor(value).url()}
        alt={value.alt ?? ""}
        width={imageSize(value)?.width ?? 1200}
        height={imageSize(value)?.height ?? 800}
        sizes={sizes}
        // cn: the caller's height limit replaces max-h-dvh
        className={cn(
          // Centred in its box when scaled down (every category)
          "min-h-0 w-full h-auto max-h-dvh object-contain object-center",
          imageClassName,
          narrow && IMAGE_COLUMNS,
        )}
      />
      {value.alt && (
        <figcaption
          className={`w-full pt-3 font-baskervilleNeoText text-1 flex justify-start gap-6 text-left ${narrow ? IMAGE_COLUMNS : ""}`}
        >
          {/* The image's number in the body: fig 1., fig 2.… */}
          {value._fig != null && (
            <span className="shrink-0">fig {value._fig}.</span>
          )}
          <span>{value.alt}</span>
        </figcaption>
      )}
    </>
  );
  return (
    <figure className={className}>
      {innerClassName ? (
        <div className={innerClassName}>{content}</div>
      ) : (
        content
      )}
    </figure>
  );
}

function buildComponents(
  category?: string,
  // Article layout: images left in the text are small and centred
  // (sticky and wide ones are laid out by the sections instead)
  articleLayout = false,
  // Each footnote's number, by its key
  footnoteNumbers: Map<string, number> = new Map(),
): PortableTextComponents {
  return {
    // reader-text: what the article reader's focus fades (ArticleReader)
    block: {
      normal: ({ children, value }) => {
        if ((value as any)._empty) return null;
        const indent = (value as any)._indented ? "indent-0" : "";
        const dropcap = (value as any)._dropcap ? "dropcap" : "";
        const initial = (value as any)._initial ? "initial" : "";
        return (
          <p
            className={`reader-text text-4 font-baskervilleNeoText text-neutral-800 w-full text-left ${indent} ${dropcap} ${initial}`}
          >
            {children}
          </p>
        );
      },
      h1: ({ children }) => <h1 className="reader-text">{children}</h1>,
      h2: ({ children }) => <h2 className="reader-text">{children}</h2>,
      blockquote: ({ children }) => (
        <blockquote className="reader-text font-baskervilleNeoText  text-left italic ">
          {children}
        </blockquote>
      ),
      quote: ({ children }) => (
        <blockquote className="reader-text font-baskervilleNeoText  text-left italic ">
          {children}
        </blockquote>
      ),
      preamble: ({ children }) => (
        <p className="reader-text font-baskervilleNeoText italic text- text-left mb-6 text-4">
          {children}
        </p>
      ),
      // Its id: the article menu jumps to it (an interview's sections)
      key: ({ children, value }) => (
        <p
          id={`section-${value._key}`}
          data-section="key"
          className="reader-text font-baskervilleNeoText  text-4  text-left scroll-mt-10"
        >
          {children}
        </p>
      ),
      // Centred across the column: full width (w-full), as the column
      // aligns its items to the start, which would shrink it to its text
      // Its id: the article menu jumps to it (an interview's sections)
      name: ({ children, value }) => (
        <p
          id={`section-${value._key}`}
          data-section="name"
          className="reader-text font-baskervilleNeoText  text-4  w-full text-left scroll-mt-10"
        >
          {children}
        </p>
      ),
    },
    types: {
      image: ({ value }) =>
        articleLayout && category === "interview" ? (
          // Interviews: every image in the text, centred in the column
          // (its caption too), at most 60% of the screen tall
          <BodyImage
            value={value}
            className="w-full flex flex-col items-center"
            imageClassName="max-h-[60dvh]"
            wide
            narrow
            sizes={IMAGE_SIZES}
          />
        ) : articleLayout ? (
          // Centred in the text column
          <BodyImage
            value={value}
            className="w-full flex flex-col items-center"
            narrow
            sizes={IMAGE_SIZES}
          />
        ) : (
          // A two-screen-tall frame; the image (with its caption) sticks
          // in the middle of the screen through it, then scrolls away with
          // the frame's end before the text continues. Its box is a screen
          // tall (no padding), the image scaled to fit (max-h-full)
          <BodyImage
            value={value}
            className="w-full h-[200dvh]"
            innerClassName="sticky top-0 h-dvh flex flex-col items-center justify-center"
            imageClassName="max-h-full"
            sizes="(min-width: 1024px) 50vw, 100vw"
          />
        ),
    },
    marks: {
      // A named key (set in Sanity) on the marked words, which show as
      // they are: the article's menu lists it by its name and jumps here
      sectionKey: ({ children, value }) => (
        <span
          id={`section-${value?._key}`}
          data-section="key"
          data-key-name={value?.name ?? ""}
          className="scroll-mt-10 font-baskervilleNeoText text-4 small-caps "
        >
          {children}
        </span>
      ),
      // A footnote: the marked words, then its number raised, which opens
      // the note in the article's menu (FOOTNOTE_EVENT)
      footnote: ({ children, value }) => {
        const n = footnoteNumbers.get(value?._key);
        return (
          <>
            {children}
            {n != null && <FootnoteRef id={value._key} n={n} />}
          </>
        );
      },
      em: ({ children }) => <em className="italic ">{children}</em>,
      // Added by markDropcap, not by editors in Sanity
      firstWord: ({ children }) => (
        <span className="dropcap-word font-normal">{children}</span>
      ),
      strong: ({ children }) => (
        <strong className="font-baskervilleNeoText font-bold">
          {children}
        </strong>
      ),
      link: ({ value, children }) => (
        <a
          href={value?.href}
          className="underline underline-offset-2 hover:opacity-60 transition-opacity"
          target="_blank"
          rel="noreferrer"
        >
          {children}
        </a>
      ),
    },
  };
}

function normalizeStyles(blocks: any[], category?: string): any[] {
  return blocks.map((block, i) => {
    let result = block;

    // existing: after "name" block, force style → normal
    if (i > 0 && blocks[i - 1]?.style === "name" && block._type === "block") {
      result = { ...result, style: "normal" };
    }

    if (
      category === "article" &&
      block._type === "block" &&
      block.style === "normal"
    ) {
      const text = block.children?.map((c: any) => c.text ?? "").join("") ?? "";

      // mark empty blocks so the renderer can suppress them
      if (text.trim() === "") {
        result = { ...result, _empty: true };
      }

      // mark block that follows an empty block as indented
      if (
        i > 0 &&
        blocks[i - 1]?._type === "block" &&
        blocks[i - 1]?.style === "normal"
      ) {
        const prevText =
          blocks[i - 1].children?.map((c: any) => c.text ?? "").join("") ?? "";
        if (prevText.trim() === "") {
          result = { ...result, _indented: true };
        }
      }
    }

    return result;
  });
}

// Index of the first normal block with text, or -1
function firstTextBlock(blocks: any[]): number {
  return blocks.findIndex(
    (b) =>
      b._type === "block" &&
      b.style === "normal" &&
      !b._empty &&
      b.children?.some((c: any) => c.text?.trim()),
  );
}

// Marks the first non-empty normal block for a drop cap, and splits the first
// word of its text into its own span with a "firstWord" mark
function markDropcap(blocks: any[]): any[] {
  const i = firstTextBlock(blocks);
  if (i === -1) return blocks;
  const block = blocks[i];
  const j = block.children.findIndex((c: any) => c.text?.trim());
  const span = block.children[j];
  const [, word, rest] = span.text.match(/^(\s*\S+)([\s\S]*)$/);
  const marks = [...(span.marks ?? []), "firstWord"];
  const split = [
    { ...span, _key: `${span._key}-first`, text: word, marks },
    ...(rest ? [{ ...span, text: rest }] : []),
  ];
  const children = [
    ...block.children.slice(0, j),
    ...split,
    ...block.children.slice(j + 1),
  ];
  return blocks.map((b, k) =>
    k === i ? { ...block, children, _dropcap: true } : b,
  );
}

// Marks the first non-empty normal block for a raised initial
function markInitial(blocks: any[]): any[] {
  const i = firstTextBlock(blocks);
  return blocks.map((b, k) => (k === i ? { ...b, _initial: true } : b));
}

type Section =
  // A wide image, on its own between the text
  | { kind: "wide"; image: any }
  // Text, with the sticky image that starts it (if any)
  | { kind: "text"; image?: any; blocks: any[] };

// Splits the blocks into sections: each sticky image starts one (holding
// the blocks after it, up to the next sticky or wide image); each wide image
// is one of its own; text before the first of them is a section without an
// image. Inline images stay among the blocks
function sections(blocks: any[]): Section[] {
  const result: Section[] = [{ kind: "text", blocks: [] }];
  for (const block of blocks) {
    const placement = block._type === "image" ? block.placement : null;
    if (placement === "wide") {
      result.push({ kind: "wide", image: block });
      result.push({ kind: "text", blocks: [] });
    } else if (placement === "sticky") {
      result.push({ kind: "text", image: block, blocks: [] });
    } else {
      const last = result[result.length - 1];
      if (last.kind === "text") last.blocks.push(block);
    }
  }
  return result.filter((s) => s.kind === "wide" || s.image || s.blocks.length);
}

// Desktop: the text in columns 8–17 of the page's 24 (24px apart, in a box 24px
// in on both sides: ArticleReader): seven columns and gaps in, ten columns and
// nine gaps wide, so in the middle
export const TEXT_COLUMNS =
  "w-full mx-auto lg:mr-0 lg:ml-[calc((100%+24px)*7/24)] lg:w-[calc((100%+24px)*10/24-24px)]";

export default function SanityPortableText({
  value,
  category,
  dropcap,
  initial,
  articleLayout,
}: {
  value: any;
  category?: string;
  // The article reader's layout, by each image's placement (set in Sanity):
  // sticky images beside the text that follows them, staying centred in
  // view while it's read (on desktop to its right; on mobile above the text, pinned below the top bar); wide images
  // on their own between the text (every image at most IMAGE_COLUMNS wide); inline images small in the text. The text
  // is in columns 8–17 of 24 on desktop (TEXT_COLUMNS)
  articleLayout?: boolean;
  // Large first letter, with the rest of the first word in tracked capitals
  dropcap?: boolean;
  // Large first letter on the first line (not dropped)
  initial?: boolean;
}) {
  let normalized = Array.isArray(value)
    ? normalizeStyles(value, category)
    : value;
  if (dropcap && Array.isArray(normalized))
    normalized = markDropcap(normalized);
  if (initial && Array.isArray(normalized))
    normalized = markInitial(normalized);
  // Number the images in the order they come (_fig: 1, 2…), for their
  // captions ("fig 1.", "fig 2."…)
  if (Array.isArray(normalized)) {
    let fig = 0;
    normalized = normalized.map((block: any) =>
      block?._type === "image" ? { ...block, _fig: ++fig } : block,
    );
  }
  const components = buildComponents(
    category,
    articleLayout,
    new Map(collectFootnotes(value).map((f) => [f.key, f.n])),
  );

  // Interviews: everything in one column, one after another (flex-col):
  // the text half the width on desktop, centred, every image inline in it,
  // centred (whatever its placement in Sanity: no sticky or wide images)
  // Desktop: the text in columns 8–17 of the 24 (TEXT_COLUMNS)
  if (articleLayout && category === "interview" && Array.isArray(normalized)) {
    return (
      <section className={TEXT_COLUMNS}>
        <div className="flex flex-col items-start justify-start gap-6 min-w-0 w-full">
          <PortableText value={normalized} components={components} />
        </div>
      </section>
    );
  }

  if (articleLayout && Array.isArray(normalized)) {
    return (
      <div className="flex flex-col gap-20 lg:gap-6">
        {sections(normalized).map((section, i) => {
          if (section.kind === "wide") {
            return (
              <BodyImage
                key={section.image._key ?? i}
                value={section.image}
                className="w-full flex flex-col items-center"
                wide
                narrow
                sizes={IMAGE_SIZES}
              />
            );
          }

          const text = (
            // 24px between the paragraphs (and headings, quotes…); at most
            // 75 characters a line (--measure, set by ArticleReader; 75ch
            // until it's measured)
            <div className="flex flex-col items-start justify-start gap-6 min-w-0 w-full">
              <PortableText value={section.blocks} components={components} />
            </div>
          );

          // No sticky image: the text alone, in columns 8–17
          if (!section.image) {
            return (
              <section key={i} className={TEXT_COLUMNS}>
                {text}
              </section>
            );
          }

          return (
            // Image first in the markup: above its text on mobile. On
            // desktop on the page's 24 columns: the text in 8–17, as the rest
            // (TEXT_COLUMNS), the image to its right, in 19–24 (the menu is
            // on the left)
            <section
              key={section.image._key ?? i}
              className="flex flex-col gap-12 lg:grid lg:grid-cols-24 lg:gap-6"
            >
              {/* Mobile: pinned below the top bar (h-16), over the text
                  as it scrolls up beneath it, at most half the screen
                  tall. Desktop: a screen-tall box, sticking at the top, the
                  image centred in it between the top and bottom bars, so it
                  stays in the middle of the screen while the section's
                  text scrolls by. self-start: a grid item stretched to the
                  row's height couldn't stick */}
              <BodyImage
                value={section.image}
                className="cart-yields sticky top-16 z-10 self-start w-full bg-background lg:top-0 lg:z-auto lg:h-dvh lg:bg-transparent flex flex-col items-center justify-center lg:row-start-1 lg:col-start-19 lg:col-span-6"
                imageClassName="max-h-[50dvh] lg:max-h-full"
                narrow
                sizes={IMAGE_SIZES}
              />
              <div className="lg:row-start-1 lg:col-start-8 lg:col-span-10">
                {text}
              </div>
            </section>
          );
        })}
      </div>
    );
  }

  return (
    <div className="flex flex-col items-start justify-start gap-4">
      <PortableText value={normalized} components={components} />
    </div>
  );
}
