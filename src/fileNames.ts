const UNSAFE_CHARS = /[\\/:*?"<>|#^[\]\p{Cc}]/gu;

/** The characters {@link isFileSafeName} rejects, besides control characters. */
export const UNSAFE_CHARS_LABEL = '\\ / : * ? " < > | # ^ [ ]';

/** Whether `name` can be used as a note's file name. */
export function isFileSafeName(name: string): boolean {
  return name.search(UNSAFE_CHARS) === -1;
}

/** `text` with each character a file name can't hold replaced by "-". */
export function fileSafe(text: string): string {
  return text.replace(UNSAFE_CHARS, "-");
}
