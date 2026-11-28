import { planFrontmatter } from "../schema/frontmatter";
import type { TypeSchema } from "../schema/types";
import type { NoteHandle, NotePorts } from "../ports";

/**
 * Create a new typed note: ensure the folder, write the body (a `body` override
 * or the schema's starter template), stamp frontmatter (`azer-type` + defaults),
 * and open it. Refuses to overwrite an existing note (surfacing the native
 * conflict rather than clobbering).
 *
 * `folder` is caller-supplied (e.g. `schema.defaultFolder`, campaign-scoped) and assumed
 * valid. If `processFrontmatter` fails after the file is created, the note is
 * left with the body but no frontmatter — the same partially-created state
 * Obsidian itself would leave on a write failure.
 */
export async function createTypedNote(
  ports: NotePorts,
  schema: TypeSchema,
  name: string,
  folder: string,
  body?: string,
): Promise<NoteHandle> {
  const trimmed = name.trim();
  if (trimmed === "") throw new Error("Note name is required");

  const path = notePath(folder, trimmed);
  if (ports.fileExists(path)) {
    throw new Error(`A note already exists at ${path}`);
  }
  await ensureFolder(ports, folder);

  const handle = await ports.createFile(path, body ?? schema.bodyTemplate);
  await ports.processFrontmatter(handle, (fm) => {
    Object.assign(fm, planFrontmatter(schema, fm));
  });
  await ports.openFile(handle);
  return handle;
}

/** Create `folder` unless it already exists. */
export async function ensureFolder(ports: NotePorts, folder: string): Promise<void> {
  if (!ports.folderExists(folder)) await ports.createFolder(folder);
}

/** The vault path of the note named `name` in `folder`. */
export function notePath(folder: string, name: string): string {
  return `${folder}/${name.trim()}.md`;
}
