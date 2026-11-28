import { fileSafe } from "../fileNames";
import { effectiveCampaign } from "../campaign";

export interface AdventureLogNote {
  title: string;
  date: string;
  body: string;
  /** Vault-relative path of the source note (used to scope by campaign). */
  path: string;
}

/** The notes owned by `campaign`, per {@link effectiveCampaign}. */
export function forCampaign(
  notes: readonly AdventureLogNote[],
  campaign: string,
  exclude?: ReadonlySet<string>,
): AdventureLogNote[] {
  return notes.filter((n) => effectiveCampaign(n.path, exclude) === campaign);
}

/** The `n` most recent notes by `date`, oldest first; ties keep input order. */
export function selectForRecap(notes: AdventureLogNote[], n: number): AdventureLogNote[] {
  if (n <= 0) return [];
  const oldestFirst = [...notes].sort((a, b) => (a.date < b.date ? -1 : a.date > b.date ? 1 : 0));
  return oldestFirst.slice(-n); // the last (most recent) n, already oldest-first
}

/**
 * `text` without its leading `---` frontmatter block, skipping a BOM and blank lines before it.
 * Returns `text` unchanged when there is no complete block.
 */
export function stripFrontmatter(text: string): string {
  // Strip a leading BOM up front: the `---` check below is exact and won't trim it off.
  const lines = text.replace(/^\uFEFF/, "").replace(/\r\n/g, "\n").split("\n");
  let open = 0;
  while (open < lines.length && lines[open].trim() === "") open++;
  if (lines[open] !== "---") return text;
  const close = lines.indexOf("---", open + 1);
  if (close === -1) return text;
  return lines.slice(close + 1).join("\n").trimStart();
}

const ISO_DAY = /^\d{4}-\d{2}-\d{2}/;

/** A file-safe "Recap <first> to <last>" title from the notes' dates; "Recap" when they're blank. */
export function recapTitle(notes: readonly AdventureLogNote[]): string {
  const ends = [notes[0], notes[notes.length - 1]].map((n) => fileSafeDate(n?.date ?? ""));
  const dates = [...new Set(ends.filter((d) => d !== ""))];
  return dates.length === 0 ? "Recap" : `Recap ${dates.join(" to ")}`;
}

function fileSafeDate(date: string): string {
  return date.match(ISO_DAY)?.[0] ?? fileSafe(date).trim();
}
