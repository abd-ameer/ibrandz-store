// FR-ROL-001: an admin page that reads the session or a staff link calls `await connection()` first, so
// Next.js renders it per request and never meets the current time while prerendering.
// A text check over the source, so it is a cheap tripwire, not a proof. Pages that read the session through
// a helper that calls connection() itself (staffMember(), stockStaff(), ...) do not call the readers
// directly, so they pass.
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

const ROOT = join(__dirname, "..", "..", "..");
const ADMIN = join("src", "app", "admin");
const READERS = /(?<![\w.$])(requireRole|getCurrentStaff|checkStaffLink)\s*\(/;
const CONNECTION = /(?<![\w.$])connection\s*\(\s*\)/;

/** The source without comments, so a comment that names requireRole() is not a call. */
function code(src: string): string {
  return src.replace(/\/\*[\s\S]*?\*\//g, "").replace(/(^|[^:"'`])\/\/.*$/gm, "$1");
}

/** Why the page breaks the rule, or null when it keeps it. */
function connectionProblem(src: string): string | null {
  const body = code(src);
  const read = READERS.exec(body);
  if (!read) return null;
  const conn = CONNECTION.exec(body);
  if (!conn) return `calls ${read[1]}() without connection()`;
  if (conn.index > read.index) return `calls ${read[1]}() before connection()`;
  return null;
}

function adminPages(): string[] {
  return readdirSync(join(ROOT, ADMIN), { recursive: true, encoding: "utf8" })
    .filter((f) => /(^|[\\/])page\.tsx$/.test(f))
    .map((f) => join(ADMIN, f));
}

describe("FR-ROL-001 admin pages call connection() before reading the session", () => {
  it("FR-ROL-001: the guard spots a page that reads the session without connection()", () => {
    expect(connectionProblem(`const s = await requireRole("staff.manage");`)).not.toBeNull();
    expect(connectionProblem(`if (await getCurrentStaff()) redirect("/admin");`)).not.toBeNull();
    expect(connectionProblem(`const l = await checkStaffLink("INVITE", t);`)).not.toBeNull();
    expect(
      connectionProblem(`const s = await requireRole();\nawait connection();`),
    ).not.toBeNull();
    // connection() first, a helper that calls it, or a comment that only names the reader: fine.
    expect(connectionProblem(`await connection();\nconst s = await requireRole();`)).toBeNull();
    expect(connectionProblem(`const actor = await stockStaff();`)).toBeNull();
    expect(connectionProblem(`{/* the page calls requireRole() itself */}\n// requireRole()`)).toBeNull();
  });

  it("FR-ROL-001: every admin page that reads the session calls connection() first", () => {
    const pages = adminPages();
    expect(pages.length).toBeGreaterThan(5);
    const offenders = pages
      .map((file) => ({ file, problem: connectionProblem(readFileSync(join(ROOT, file), "utf8")) }))
      .filter((o) => o.problem !== null);
    expect(offenders, 'Add `await connection()` (from "next/server") before the read').toEqual([]);
  });

  it("FR-ROL-001: the admin is never cached", () => {
    const cached = readdirSync(join(ROOT, ADMIN), { recursive: true, encoding: "utf8" })
      .filter((f) => /\.(ts|tsx)$/.test(f))
      .map((f) => join(ADMIN, f))
      .filter((f) => /["']use cache/.test(code(readFileSync(join(ROOT, f), "utf8"))));
    expect(cached).toEqual([]);
  });
});
