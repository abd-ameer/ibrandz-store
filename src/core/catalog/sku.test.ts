import { describe, expect, it } from "vitest";
import { buildSku, colourCode } from "./sku";

describe("FR-CAT-012 SKUs and colour codes", () => {
  it("FR-CAT-012: the SKU is category, 4-digit product number, colour, size", () => {
    const values = [
      { code: "M", typePosition: 1 },
      { code: "BLA", typePosition: 0 },
    ];
    expect(buildSku("TSH", 42, values)).toBe("TSH-0042-BLA-M");
  });

  it("FR-CAT-012 (DEC-174): the first 3 letters, skipping spaces, digits and symbols", () => {
    expect(colourCode("Black", [])).toBe("BLA");
    expect(colourCode("Navy", [])).toBe("NAV");
    expect(colourCode("Light Blue", [])).toBe("LIG");
    expect(colourCode("  2-tone, red", [])).toBe("TON");
  });

  it("FR-CAT-012 (DEC-174): a clash replaces the last letter with 2, then 3", () => {
    expect(colourCode("Light Grey", ["LIG"])).toBe("LI2");
    expect(colourCode("Light Green", ["LIG", "LI2"])).toBe("LI3");
  });

  it("FR-CAT-012 (DEC-174): short names are padded with X, no letters gives COL", () => {
    expect(colourCode("Re", [])).toBe("REX");
    expect(colourCode("123", [])).toBe("COL");
    expect(colourCode("#1", ["COL"])).toBe("CO2");
  });
});
