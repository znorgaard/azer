/** A note seen during a vault scan, referenced by its vault-relative path. */
export interface AzerNoteRef {
  path: string;
}

/** The first segment of a nested `path`, or null for a root-level file. */
export function campaignOf(path: string): string | null {
  const slash = path.indexOf("/");
  // > 0 so a leading-slash path counts as root-level.
  return slash > 0 ? path.slice(0, slash) : null;
}

const byName = (a: string, b: string): number => a.localeCompare(b, undefined, { sensitivity: "base" });

/** Shared empty exclude set (read-only; never mutated). */
const EMPTY: ReadonlySet<string> = new Set();

/**
 * The campaign that owns `path`, or "" for root-level notes and notes under an excluded folder.
 * `exclude` holds lower-cased folder names (see `typeFolderNames`), matched case-insensitively; the campaign keeps its casing.
 */
export function effectiveCampaign(path: string, exclude: ReadonlySet<string> = EMPTY): string {
  const c = campaignOf(path);
  return c === null || exclude.has(c.toLowerCase()) ? "" : c;
}

/** Distinct campaigns that own at least one of `notes`, sorted case-insensitively. */
export function detectCampaigns(notes: readonly AzerNoteRef[], exclude: ReadonlySet<string> = EMPTY): string[] {
  const seen = new Set<string>();
  for (const note of notes) {
    const c = effectiveCampaign(note.path, exclude);
    if (c !== "") seen.add(c);
  }
  return [...seen].sort(byName);
}

/** `typeFolder` inside `campaign` (either may be blank), sanitized so it stays in the vault. */
export function scopedFolder(campaign: string, typeFolder: string): string {
  const c = sanitizeFolder(campaign);
  const f = sanitizeFolder(typeFolder);
  if (f === "") return c;
  return c === "" ? f : `${c}/${f}`;
}

/** Trim path segments and drop empty / "." / ".." parts so a path can't escape the vault. */
function sanitizeFolder(path: string): string {
  return path
    .split("/")
    .map((seg) => seg.trim())
    .filter((seg) => seg !== "" && seg !== "." && seg !== "..")
    .join("/");
}

/** The picker entry meaning "no campaign folder" — notes go to bare type folders. */
export const VAULT_ROOT_LABEL = "(Vault root)";

/** The option list and preselected value driving a campaign picker. */
export interface PickerState {
  options: string[];
  selected: string;
}

/**
 * Picker options (the vault root, then `detected` plus the active note's campaign, sorted)
 * and the preselected value: the active note's campaign, else the vault root.
 */
export function pickerState(
  detected: readonly string[],
  activePath: string | null,
  exclude: ReadonlySet<string> = EMPTY,
): PickerState {
  const activeCampaign = activePath !== null ? effectiveCampaign(activePath, exclude) : "";
  const set = new Set<string>(detected);
  if (activeCampaign !== "") set.add(activeCampaign);
  // A folder literally named the sentinel would otherwise appear twice.
  const campaigns = [...set].filter((c) => c !== VAULT_ROOT_LABEL).sort(byName);
  const options = [VAULT_ROOT_LABEL, ...campaigns];
  return { options, selected: activeCampaign !== "" ? activeCampaign : VAULT_ROOT_LABEL };
}

/** Detect campaigns and build picker state in one call (the live commands' entry point). */
export function campaignPicker(
  refs: readonly AzerNoteRef[],
  activePath: string | null,
  exclude: ReadonlySet<string> = EMPTY,
): PickerState {
  return pickerState(detectCampaigns(refs, exclude), activePath, exclude);
}

/** The campaign folder for a picker value: "" for the vault root or a blank, else its first sanitized segment. */
export function campaignFromPick(value: string): string {
  if (value.trim() === VAULT_ROOT_LABEL) return "";
  return sanitizeFolder(value).split("/")[0];
}
