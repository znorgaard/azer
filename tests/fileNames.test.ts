import { describe, expect, it } from "vitest";
import { fileSafe, isFileSafeName } from "../src/fileNames";

describe("isFileSafeName", () => {
  it("accepts ordinary names and rejects path, link, and control characters", () => {
    expect(isFileSafeName("Loot (CR 5)")).toBe(true);
    for (const name of ["Loot: CR 5", "Loot/Rare", "Loot [rare]", "a#b", "line\nbreak"]) {
      expect(isFileSafeName(name)).toBe(false);
    }
  });

  it("gives the same answer on repeated calls", () => {
    expect(isFileSafeName("a:b")).toBe(false);
    expect(isFileSafeName("a:b")).toBe(false);
  });
});

describe("fileSafe", () => {
  it("replaces every unsafe character with a dash", () => {
    expect(fileSafe('a\\b/c:d*e?f"g<h>i|j#k^l[m]n\to')).toBe("a-b-c-d-e-f-g-h-i-j-k-l-m-n-o");
  });
});
