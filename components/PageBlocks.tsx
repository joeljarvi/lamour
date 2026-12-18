import Image from "next/image";
import { getTranslations } from "next-intl/server";
import type { PortableTextBlock } from "@portabletext/react";
import SanityPortableText, {
  TEXT_COLUMNS,
} from "@/components/SanityPortableText";
import { Link } from "@/i18n/navigation";
import {
  COVER_CELL,
  COVER_GRID,
  TILE_BOX,
  TILE_CAPTION,
  TILE_IMAGE,
} from "@/lib/coverStyles";
import { imageRatio, urlFor } from "@/lib/sanity/image";
import { cn } from "@/lib/utils";

type SanityImage = {
  _key?: string;
  asset?: unknown;
  crop?: { top?: number; bottom?: number; left?: number; right?: number };
  alt?: string;
  caption?: string;
};
type VerticalImages = {
  _type: "verticalImages";
  _key: string;
  images?: SanityImage[];
};
type ImageGrid = {
  _type: "imageGrid";
  _key: string;
  items?: {
    _key: string;
    image?: SanityImage;
    title?: string;
    text?: string;
    link?: string;
  }[];
};
type PdfViewer = {
  _type: "pdfViewer";
  _key: string;
  title?: string;
  url?: string;
};
type LayoutBlock = VerticalImages | ImageGrid | PdfViewer;
const LAYOUT = ["verticalImages", "imageGrid", "pdfViewer"];

// A CMS page's contents (Sanity: "Content"): its text and images as the
// articles' (SanityPortableText), and between them the layout blocks: images
// one under another, images in the covers' grid, a PDF
export default async function PageBlocks({
  value,
}: {
  value: PortableTextBlock[];
}) {
  const t = await getTranslations("Page");
  // The text between the layout blocks kept together, each run as one
  const parts: (PortableTextBlock[] | LayoutBlock)[] = [];
  for (const block of value) {
    if (LAYOUT.includes(block._type)) {
      parts.push(block as unknown as LayoutBlock);
    } else {
      const last = parts.at(-1);
      if (Array.isArray(last)) last.push(block);
      else parts.push([block]);
    }
  }
  return (
    <div className="flex flex-col gap-24">
      {parts.map((part) => {
        if (Array.isArray(part))
          return (
            // Short paragraphs at the column's left too; the headings' sizes
            <div
              key={part[0]._key}
              className="px-6 [&_h1]:text-6 [&_h2]:text-4 [&_h2]:font-bold [&_p]:w-full"
            >
              <SanityPortableText value={part} articleLayout />
            </div>
          );
        if (part._type === "verticalImages")
          return <Vertical key={part._key} block={part} />;
        if (part._type === "imageGrid")
          return <Grid key={part._key} block={part} />;
        return <Pdf key={part._key} block={part} label={t("openPdf")} />;
      })}
    </div>
  );
}

// Images one under another, each as large as the hero pages' image (the size
// chosen in "Inställningar": hero-image, globals.css), whole, its caption
// centred under it
function Vertical({ block }: { block: VerticalImages }) {
  return (
    <div className="grid grid-cols-4 gap-x-3 gap-y-24 px-6 lg:grid-cols-24 lg:gap-x-6">
      {block.images
        ?.filter((image) => image.asset)
        .map((image, i) => (
          <figure key={image._key ?? i} className="hero-image flex flex-col">
            <Image
              src={urlFor(image).width(1600).url()}
              alt={image.alt ?? image.caption ?? ""}
              width={1600}
              height={Math.round(1600 / imageRatio(image))}
              sizes="(min-width: 1024px) 25vw, 100vw"
              className="block h-auto w-full"
            />
            {image.caption && (
              <figcaption className="p-3 text-center font-baskervilleNeoText text-2">
                {image.caption}
              </figcaption>
            )}
          </figure>
        ))}
    </div>
  );
}

// Images in the covers' grid (COVER_GRID: the size chosen in
// "Inställningar"), each in a 3:4 box, its title in bold and its text
// centred below; the image and the title leading to its link, if any
function Grid({ block }: { block: ImageGrid }) {
  return (
    <ul className={cn(COVER_GRID, "mx-0 px-6")}>
      {block.items?.map((item) => {
        const external = item.link && /^(https?:|mailto:)/.test(item.link);
        const image = (
          <div className={TILE_BOX}>
            {item.image?.asset ? (
              <Image
                src={urlFor(item.image).width(1200).url()}
                alt={item.image.alt ?? item.title ?? ""}
                width={1200}
                height={1600}
                sizes="(min-width: 1024px) 25vw, 100vw"
                className={TILE_IMAGE}
              />
            ) : null}
          </div>
        );
        const to = (children: React.ReactNode): React.ReactNode =>
          !item.link ? (
            children
          ) : external ? (
            <a href={item.link} target="_blank" rel="noreferrer">
              {children}
            </a>
          ) : (
            <Link href={item.link}>{children}</Link>
          );
        return (
          <li key={item._key} className={cn(COVER_CELL, "flex flex-col")}>
            {to(image)}
            {(item.title || item.text) && (
              <div className={cn(TILE_CAPTION, "text-center")}>
                {item.title && <h3 className="font-bold">{to(item.title)}</h3>}
                {item.text && <p>{item.text}</p>}
              </div>
            )}
          </li>
        );
      })}
    </ul>
  );
}

// A PDF, in the text's columns, 90% of the screen tall, in the browser's
// own viewer; its title above it, a link opening it on its own below (phones
// often show only its first page, or none)
function Pdf({ block, label }: { block: PdfViewer; label: string }) {
  if (!block.url) return null;
  return (
    <section className="px-6 font-baskervilleNeoText text-2">
      <div className={cn(TEXT_COLUMNS, "flex flex-col gap-3")}>
        {block.title && <h2 className="font-bold">{block.title}</h2>}
        <iframe
          src={block.url}
          title={block.title ?? "PDF"}
          className="h-[90dvh] w-full border-0 bg-neutral-100"
        />
        <a
          href={block.url}
          target="_blank"
          rel="noreferrer"
          className="self-start underline-offset-4 hover:underline"
        >
          {label}
        </a>
      </div>
    </section>
  );
}
