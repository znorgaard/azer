import { describe, expect, it } from "vitest";
import { errorMessage } from "../src/errors";

describe("errorMessage", () => {
  it("uses an Error's message without the 'Error:' prefix", () => {
    expect(errorMessage(new Error("A note already exists"))).toBe("A note already exists");
  });

  it("stringifies a non-Error throw", () => {
    expect(errorMessage("boom")).toBe("boom");
  });
});
