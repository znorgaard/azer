import { Setting } from "obsidian";

/** Monotonic suffix for datalist element ids — collision-free and deterministic. */
let datalistSeq = 0;

/**
 * Add a Campaign field preset to `state.selected` and suggesting `state.options`; returns a getter for its trimmed value.
 * `onEnter` fires on Enter in the field.
 */
export function addCampaignField(
  containerEl: HTMLElement,
  state: { readonly options: readonly string[]; readonly selected: string },
  onEnter?: () => void,
): () => string {
  let value = state.selected;
  new Setting(containerEl).setName("Campaign").addText((text) => {
    text.setPlaceholder("Campaign (new or existing)").setValue(state.selected).onChange((v) => (value = v));
    const listId = `azer-campaigns-${datalistSeq++}`;
    // createEl keeps the datalist in the input's own document, so popout windows work.
    const datalist = containerEl.createEl("datalist", { attr: { id: listId } });
    for (const opt of state.options) {
      datalist.createEl("option", { value: opt });
    }
    text.inputEl.setAttribute("list", listId);
    if (onEnter) {
      text.inputEl.addEventListener("keydown", (e) => {
        if (e.key === "Enter") onEnter();
      });
    }
  });
  return () => value.trim();
}
