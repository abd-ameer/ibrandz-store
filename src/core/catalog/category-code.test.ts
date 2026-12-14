import { describe, expect, it } from "vitest";
import { CATEGORY_CODE_PATTERN, suggestCategoryCode } from "./category-code";

describe("category code", () => {
  it("FR-CAT-012 (DEC-173) suggests TSH for T-shirts, skipping anything that is not a letter", () => {
    expect(suggestCategoryCode("T-shirts")).toBe("TSH");
    expect(suggestCategoryCode("Shirts")).toBe("SHI");
    expect(suggestCategoryCode("3 4 jeans")).toBe("JEA");
    expect(suggestCategoryCode("Ab")).toBe("AB");
    expect(suggestCategoryCode("123")).toBe("");
  });

  it("FR-CAT-012 accepts exactly 3 capital letters", () => {
    expect(CATEGORY_CODE_PATTERN.test("TSH")).toBe(true);
    for (const bad of ["TS", "TSHI", "T1H", "tsh", "T H"])
      expect(CATEGORY_CODE_PATTERN.test(bad)).toBe(false);
  });
});
