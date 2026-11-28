import { AIError, type Complete } from "./client";
import { type Die, type DieSpec, type ParsedEntry, VALID_DICE, dieLabel, isDieLine, parseTable } from "../tables/parse";

export const TABLE_SYSTEM =
  "You generate Dungeons & Dragons random tables in a specific text format.\n" +
  "Output ONLY the table body — no code fences, no numbering, no preamble, no commentary, no blank lines.\n" +
  "Format:\n" +
  "- The FIRST line must be `die: dN` (a single die) or `die: KdN` (a pool of K dice, e.g. `2d6`, `3d10`), where N is one of 4, 6, 8, 10, 12, 20, 100.\n" +
  "- Then one outcome per line.\n" +
  "- Use a die (or pool) with at least as many possible results as outcomes: a single dN has N results; a pool KdN has K*(N-1)+1 (e.g. 2d6 has 11).\n" +
  "- Prefix an outcome with `Nx ` (e.g. `3x Bandits`) to make it N times more likely; leave rare results unprefixed.\n" +
  "- Use [[wikilinks]] for places or NPCs when natural.\n" +
  "Example:\n" +
  "die: d8\n3x Goblin scouts\n2x A wolf pack\nA [[Redbrand]] patrol\nAn abandoned cart\nA lost child\nNothing";

/** Wrap a bare azer-table body in the fenced ```azer-table code block the renderer reads. */
export function fencedAzerTable(body: string): string {
  return "```azer-table\n" + body.trim() + "\n```\n";
}

/** Strip a surrounding markdown code fence the model sometimes adds despite instructions (CRLF-safe). */
export function sanitizeTableBody(text: string): string {
  const t = text.trim();
  const fenced = t.match(/^```[^\r\n]*\r?\n([\s\S]*?)\r?\n```$/);
  return (fenced ? fenced[1] : t).trim();
}

/** `current` if it fits `entryCount`, else the smallest standard die that does, or null if none does. */
export function chooseDie(current: Die, entryCount: number): Die | null {
  if (current >= entryCount) return current;
  for (const d of VALID_DICE) {
    if (d >= entryCount) return d;
  }
  return null;
}

function renderBody(die: DieSpec, entries: readonly ParsedEntry[]): string {
  const lines = entries.map((e) => {
    // A bare text that looks like a weight or a die line would re-parse as one.
    const ambiguous = /^\d+x\s/.test(e.text) || isDieLine(e.text);
    return e.weight > 1 || ambiguous ? `${e.weight}x ${e.text}` : e.text;
  });
  return `die: ${dieLabel(die)}\n${lines.join("\n")}`;
}

/** How many distinct results a pool of `n` dice of `m` faces can roll (2d6 → 11). */
function poolSums(die: DieSpec): number {
  return die.n * (die.m - 1) + 1;
}

type RepairResult = { ok: true; body: string } | { ok: false; error: string };

/** Re-render the model's table on a die that fits its entries; fails only on malformed output. */
function repairTable(text: string): RepairResult {
  const parsed = parseTable(sanitizeTableBody(text));
  if (!parsed.ok) return { ok: false, error: parsed.error };

  // Keep the model's pool if it fits; otherwise use the smallest single die that does.
  const spec = parsed.table.die;
  const entryCount = parsed.table.entries.length;
  let die: DieSpec;
  if (spec.n > 1 && poolSums(spec) >= entryCount) {
    die = spec;
  } else {
    const m = chooseDie(spec.m, entryCount);
    if (m === null) {
      return { ok: false, error: `too many entries (${entryCount}) for the largest die (d100)` };
    }
    die = { n: 1, m };
  }

  return { ok: true, body: renderBody(die, parsed.table.entries) };
}

/** A valid azer-table body from the model, retrying once with the error; throws AIError if both fail. */
export async function generateTable(complete: Complete, prompt: string): Promise<string> {
  const user = `Generate a random table about: ${prompt}`;

  const first = repairTable(await complete(TABLE_SYSTEM, user));
  if (first.ok) return first.body;

  const retryUser = `${user}\n\nThe previous output was invalid: ${first.error}. Return a corrected table body, nothing else.`;
  const second = repairTable(await complete(TABLE_SYSTEM, retryUser));
  if (second.ok) return second.body;

  throw new AIError(`The model returned an invalid table twice. Last error: ${second.error}`);
}
