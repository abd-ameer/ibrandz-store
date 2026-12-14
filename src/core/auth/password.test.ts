import { describe, expect, it } from "vitest";
import { checkNewPassword, hashPassword, PASSWORD_MIN_LENGTH, verifyPassword } from "./password";

describe("FR-ADM-001 passwords", () => {
  it("FR-ADM-001: a 9-character password is refused with a message that the minimum is 10", async () => {
    expect(PASSWORD_MIN_LENGTH).toBe(10);
    expect(checkNewPassword("123456789")).toBe("Password must be at least 10 characters.");
    await expect(hashPassword("123456789")).rejects.toThrow(/at least 10/);
  });

  it("FR-ADM-001: a 10-character password is accepted", () => {
    expect(checkNewPassword("1234567890")).toBeNull();
  });

  it("FR-ADM-001: hashes with scrypt and a salt, and verifies only the right password", async () => {
    const a = await hashPassword("long enough pass");
    const b = await hashPassword("long enough pass");
    expect(a).toMatch(/^scrypt\$/);
    expect(a).not.toContain("long enough pass");
    expect(a).not.toBe(b); // different salt each time
    expect(await verifyPassword("long enough pass", a)).toBe(true);
    expect(await verifyPassword("long enough pasS", a)).toBe(false);
    expect(await verifyPassword("anything", "not-a-hash")).toBe(false);
  });
});
