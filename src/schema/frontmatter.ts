import type { TypeSchema } from "./types";

export const AZER_TYPE_KEY = "azer-type";

/**
 * Keys to merge into a `schema` note's frontmatter: `azer-type`, plus each field's default that `existing` lacks.
 * Array defaults are fresh copies.
 */
export function planFrontmatter(
  schema: TypeSchema,
  existing: Record<string, unknown> = {},
): Record<string, unknown> {
  const additions: Record<string, unknown> = { [AZER_TYPE_KEY]: schema.azerType };
  for (const field of schema.fields) {
    if (!Object.hasOwn(existing, field.key)) {
      additions[field.key] = typeof field.default === "string" ? field.default : [...field.default];
    }
  }
  return additions;
}
