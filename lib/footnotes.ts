// Footnotes: marked on words in an article's text in Sanity (the
// "Footnote" annotation, its note in `text`). Numbered 1, 2, 3… in the
// order they come in the text

export type Footnote = { key: string; n: number; text: string };

// The event a footnote's number in the text sends (its key as detail): the
// article's menu opens its footnotes and shows that one
export const FOOTNOTE_EVENT = "article-footnote";

type Block = {
  _type?: string;
  markDefs?: { _key: string; _type: string; text?: string }[];
  children?: { marks?: string[] }[];
};

export function collectFootnotes(body: unknown): Footnote[] {
  if (!Array.isArray(body)) return [];
  const notes: Footnote[] = [];
  const seen = new Set<string>();
  for (const block of body as Block[]) {
    if (block?._type !== "block") continue;
    const defs = new Map(
      (block.markDefs ?? [])
        .filter((d) => d._type === "footnote")
        .map((d) => [d._key, d]),
    );
    if (defs.size === 0) continue;
    for (const child of block.children ?? [])
      for (const mark of child.marks ?? []) {
        const def = defs.get(mark);
        if (!def || seen.has(mark)) continue;
        seen.add(mark);
        notes.push({ key: mark, n: notes.length + 1, text: def.text ?? "" });
      }
  }
  return notes;
}
