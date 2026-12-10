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

// In the articles: an image (and its caption) at most two columns wide, as
// the cover. Desktop: two of the top bar's 12 (40px in on the left, 20px on
// the right, 12px apart); mobile: two of 4 (20px in, 12px apart)
const IMAGE_COLUMNS =
  "max-w-[calc((var(--page-w,100vw)-76px)/2+12px)] lg:max-w-[calc((var(--page-w,100vw)-192px)/6+12px)]";
const IMAGE_SIZES = "(min-width: 1024px) 17vw, 50vw";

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
  // At most two columns wide (IMAGE_COLUMNS), the caption too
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
          className={`w-full pt-3 font-baskervilleNeoText text-1 flex justify-between gap-6 ${wide ? "" : "text-left"} ${narrow ? IMAGE_COLUMNS : ""}`}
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
  const normalAlign = "text-left";
  return {
    block: {
      normal: ({ children, value }) => {
        if ((value as any)._empty) return null;
        const indent = (value as any)._indented ? "indent-0" : "";
        const dropcap = (value as any)._dropcap ? "dropcap" : "";
        const initial = (value as any)._initial ? "initial" : "";
        return (
          <p
            className={`text-4 font-baskervilleNeoText text-neutral-800 ${normalAlign} ${indent} ${dropcap} ${initial}  mx-auto `}
          >
            {children}
          </p>
        );
      },
      h1: ({ children }) => <h1 className="">{children}</h1>,
      h2: ({ children }) => <h2 className="">{children}</h2>,
      blockquote: ({ children }) => (
        <blockquote className="font-baskervilleNeoText  text-left italic ">
          {children}
        </blockquote>
      ),
      quote: ({ children }) => (
        <blockquote className="font-baskervilleNeoText  text-left italic ">
          {children}
        </blockquote>
      ),
      preamble: ({ children }) => (
        <p className="font-baskervilleNeoText italic text- text-left mb-6 text-4">
          {children}
        </p>
      ),
      // Its id: the article menu jumps to it (an interview's sections)
      key: ({ children, value }) => (
        <p
          id={`section-${value._key}`}
          data-section="key"
          className="font-baskervilleNeoText  text-4  text-left scroll-mt-10"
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
          className="   font-baskervilleNeoText  text-4  w-full text-left scroll-mt-10"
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

// Desktop: the text in columns 4–9 of the top bar's 12 (12px apart, in a
// box 40px in on the left and 20px on the right: ArticleReader): three
// columns and gaps in, six columns and five gaps wide
export const TEXT_COLUMNS =
  "w-full mx-auto lg:mr-0 lg:ml-[calc((100%-132px)/4+36px)] lg:w-[calc((100%-132px)/2+60px)]";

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
  // view while it's read (on desktop half the width, alternating right and
  // left; on mobile above the text, pinned below the top bar); wide images
  // on their own between the text (every image at most two columns wide); inline images small in the text. The text
  // is half the width on desktop, centred where there's no sticky image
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
  // Desktop: the text in columns 4–9 of the 12 (TEXT_COLUMNS)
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
    // Sticky images alternate sides: right, left, right…
    let stickyCount = 0;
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

          // No sticky image: the text alone, in columns 4–9
          if (!section.image) {
            return (
              <section key={i} className={TEXT_COLUMNS}>
                {text}
              </section>
            );
          }

          const left = stickyCount++ % 2 === 1;
          return (
            // Image first in the markup: above its text on mobile. On
            // desktop two equal columns, the image on the right (or, every
            // other one, the left)
            <section
              key={section.image._key ?? i}
              className="flex flex-col gap-12 lg:grid lg:grid-cols-2 lg:gap-6"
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
                className={`sticky top-16 z-10 self-start w-full bg-background lg:top-0 lg:z-auto lg:h-dvh lg:bg-transparent flex flex-col items-center justify-center lg:row-start-1 ${left ? "lg:col-start-1" : "lg:col-start-2"}`}
                imageClassName="max-h-[50dvh] lg:max-h-full"
                narrow
                sizes={IMAGE_SIZES}
              />
              <div
                className={`lg:row-start-1 ${left ? "lg:col-start-2" : "lg:col-start-1"}`}
              >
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
