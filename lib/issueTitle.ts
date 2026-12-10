// Issue titles are stored as "#<number> - <name>" in Sanity, a double issue
// as "#<number>-<number> <name>" ("#22-23 DRUNK"); the number is shown
// separately, so drop the prefix when displaying.
const ISSUE_PREFIX = /^#\d+(?:\s*[-–—]\s*#?\d+(?=\s))?\s*[-–—]?\s*/;

// A double issue's second number ("#22-23 DRUNK" → 23)
const DOUBLE_ISSUE = /^#\d+\s*[-–—]\s*#?(\d+)(?=\s)/;

export function issueTitle(title: string) {
  return title.replace(ISSUE_PREFIX, "");
}

// The issue's title with a capital on each word and the rest small, however
// it's typed in Sanity: "CAN'T HELP MYSELF" → "Can't Help Myself" (a letter
// after an apostrophe isn't a new word)
export function issueTitleCase(title: string) {
  return issueTitle(title)
    .toLocaleLowerCase("sv")
    .replace(/(?<![\p{L}\p{N}'’´])\p{L}/gu, (c) => c.toLocaleUpperCase("sv"));
}

// The issue's number as shown: "#22", or "#22—#23" for a double issue;
// `hash: false`: without the "#", a double issue's numbers with a slash
// ("22", "22/23")
export function issueNumberLabel(
  issue: {
    issueNumber?: number | string;
    title: string;
  },
  { hash = true }: { hash?: boolean } = {},
) {
  const second = issue.title.match(DOUBLE_ISSUE)?.[1];
  if (!hash)
    return second ? `${issue.issueNumber}/${second}` : `${issue.issueNumber}`;
  return second ? `#${issue.issueNumber}—#${second}` : `#${issue.issueNumber}`;
}
