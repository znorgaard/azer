import type { App } from "obsidian";
import type { AzerNoteRef } from "./campaign";
import { AZER_TYPE_KEY } from "./schema/frontmatter";

/** A ref for every note with an `azer-type`, and the active file's path. */
export function campaignContext(app: App): { refs: AzerNoteRef[]; activePath: string | null } {
  const refs: AzerNoteRef[] = [];
  for (const file of app.vault.getMarkdownFiles()) {
    const azerType: unknown = app.metadataCache.getFileCache(file)?.frontmatter?.[AZER_TYPE_KEY];
    if (typeof azerType === "string") refs.push({ path: file.path });
  }
  return { refs, activePath: app.workspace.getActiveFile()?.path ?? null };
}
