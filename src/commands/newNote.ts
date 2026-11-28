import { planFrontmatter } from "../schema/frontmatter";
import type { TypeSchema } from "../schema/types";
import type { NoteHandle, NotePorts } from "../ports";

/**
 * Create and open a `schema` note named `name` in `folder`, with `body` or the schema's template and stamped frontmatter.
 * Throws if the note already exists.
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
