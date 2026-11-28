import { apportion, apportionPool, formatRange } from "./apportion";
import { dieLabel, parseTable } from "./parse";

/** An `azer-table` block's lookup as a Markdown table, or a warning callout on error. */
export function azerTableMarkdown(source: string): string {
  const parsed = parseTable(source);
  if (!parsed.ok) return warningCallout(parsed.error);

  const { die, entries } = parsed.table;
  const weights = entries.map((e) => e.weight);
  const result =
    die.n === 1 ? apportion(die.m, weights) : apportionPool(die.n, die.m, weights);
  if (!result.ok) return warningCallout(result.error);

  // Pad only percentile d100 faces (01–09); pool sums never need it.
  const pad = die.n === 1 && die.m === 100;
  const rows = entries.map(
    (e, i) => `| ${formatRange(result.ranges[i], pad)} | ${escapeCell(e.text)} |`,
  );
  return [`| Roll (${dieLabel(die)}) | Result |`, "| --- | --- |", ...rows].join("\n");
}

function warningCallout(message: string): string {
  return `> [!warning] Azer table\n> ${message}`;
}

// Escaping `|` also gives the in-table form of an aliased wikilink.
function escapeCell(text: string): string {
  return text.replace(/\|/g, "\\|");
}
