import { describe, expect, it } from "vitest";
import { assertLKR, formatLKR } from "./money";

describe("NFR-TECH-001 money is whole LKR integers", () => {
  it("formats whole rupees with thousands separators", () => {
    expect(formatLKR(2490)).toBe("LKR 2,490");
    expect(formatLKR(0)).toBe("LKR 0");
  });

  it("refuses fractions and negatives", () => {
    expect(() => assertLKR(10.5)).toThrow();
    expect(() => assertLKR(-1)).toThrow();
  });
});
