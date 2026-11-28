/** A reference to a note by vault-relative path. */
export interface NoteHandle {
  path: string;
}

/** The seam between domain logic and Obsidian; `FakePorts` implements it in tests. */
export interface NotePorts {
  folderExists(path: string): boolean;
  createFolder(path: string): Promise<void>;
  fileExists(path: string): boolean;
  createFile(path: string, data: string): Promise<NoteHandle>;
  processFrontmatter(handle: NoteHandle, fn: (fm: Record<string, unknown>) => void): Promise<void>;
  openFile(handle: NoteHandle): Promise<void>;
}
