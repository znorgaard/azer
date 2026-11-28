import { type Editor, Notice, Plugin, TFile, normalizePath } from "obsidian";
import { createTypedNote } from "./commands/newNote";
import { errorMessage } from "./errors";
import { makeObsidianPorts } from "./obsidianPorts";
import { promptForNewNote } from "./nameModal";
import type { TypeSchema } from "./schema/types";
import { CONFIG_PATH, loadNoteTypes } from "./schema/loadTypes";
import { BACKLINKS_BASE_BLOCK, TABLE_SCHEMA } from "./schema/defaultTypes";
import { AzerSettingTab } from "./settingsTab";
import { type AzerSettings, mergeSettings, typeFolderNames } from "./settings";
import type { NotePorts } from "./ports";
import { registerAzerTable } from "./tables/codeBlock";
import { registerAiCommands } from "./commands/aiCommands";
import { campaignContext } from "./campaignScan";
import { type PickerState, campaignPicker, scopedFolder } from "./campaign";

export default class AzerPlugin extends Plugin {
  settings: AzerSettings = mergeSettings(null);
  /** All note types, resolved from azer.yaml on load. */
  private schemas: TypeSchema[] = [];
  ports!: NotePorts;

  async onload(): Promise<void> {
    await this.loadSettings();
    this.ports = makeObsidianPorts(this.app);

    registerAzerTable(this);
    registerAiCommands(this);
    this.addCommand({
      id: "insert-backlinks-table",
      name: "Insert backlinks table",
      editorCallback: (editor: Editor) =>
        editor.replaceSelection(BACKLINKS_BASE_BLOCK),
    });
    this.addSettingTab(new AzerSettingTab(this.app, this));

    // The vault index isn't ready during onload, so an existing azer.yaml can look missing.
    this.app.workspace.onLayoutReady(() => void this.registerNoteTypes());
  }

  /** Resolve note types from azer.yaml and register a "New X" command per type. */
  private async registerNoteTypes(): Promise<void> {
    const { schemas, errors } = await loadNoteTypes(this.app);
    this.schemas = schemas;
    if (errors.length > 0) {
      console.warn(`Azer: ${errors.length} issue(s) in azer.yaml:`, errors);
      const frag = this.configLink(
        `Azer: ${errors.length} issue(s) in `,
        " — open it to fix (details in the developer console).",
      );
      new Notice(frag, 15000);
    }

    // New types get a command only after a reload; re-registering live needs a private API.
    for (const schema of this.schemas) {
      this.addCommand({
        id: `new-${schema.azerType}`,
        name: `New ${schema.label}`,
        callback: () => void this.newNote(schema),
      });
    }
  }

  /** Open `azer.yaml` in a new tab, or in the default app without a YAML editor plugin. */
  async openConfigFile(): Promise<void> {
    const file = this.app.vault.getAbstractFileByPath(normalizePath(CONFIG_PATH));
    if (file instanceof TFile) {
      await this.app.workspace.getLeaf("tab").openFile(file);
    } else {
      new Notice(`${CONFIG_PATH} not found in this vault.`);
    }
  }

  /** `before`, a link that opens `azer.yaml`, then `after`. */
  configLink(before: string, after: string): DocumentFragment {
    const frag = new DocumentFragment();
    frag.appendText(before);
    const link = frag.createEl("a", { text: CONFIG_PATH, href: "#" });
    link.addEventListener("click", (e) => {
      e.preventDefault();
      void this.openConfigFile();
    });
    frag.appendText(after);
    return frag;
  }

  /** The `table` schema from azer.yaml, or the hardcoded fallback if deleted. */
  tableSchema(): TypeSchema {
    return this.schemas.find((s) => s.azerType === "table") ?? TABLE_SCHEMA;
  }

  /** Lower-cased folder names Azer owns — excluded from the campaign picker. */
  folderExclusions(): ReadonlySet<string> {
    // Generate table still writes to the fallback folder when the `table` type is deleted.
    return typeFolderNames([
      ...this.schemas.map((s) => s.defaultFolder),
      this.tableSchema().defaultFolder,
      this.settings.recapsFolder,
    ]);
  }

  /** Picker options and default for the vault's campaigns and the active note. */
  campaignPickerState(): PickerState {
    const { refs, activePath } = campaignContext(this.app);
    return campaignPicker(refs, activePath, this.folderExclusions());
  }

  private async newNote(schema: TypeSchema): Promise<void> {
    try {
      const result = await promptForNewNote(this.app, schema.label, this.campaignPickerState());
      if (!result) return;
      const folder = scopedFolder(result.campaign, schema.defaultFolder);
      await createTypedNote(this.ports, schema, result.name, folder);
    } catch (err) {
      new Notice(errorMessage(err));
    }
  }

  async loadSettings(): Promise<void> {
    this.settings = mergeSettings(await this.loadData());
  }

  async saveSettings(): Promise<void> {
    await this.saveData(this.settings);
  }
}
