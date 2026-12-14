import { describe, expect, it } from "vitest";
import { emailLayout, escapeHtml } from "./layout";

describe("FR-ORD-008 base email layout", () => {
  it("FR-ORD-008: wraps the body with the I-BRANDZ text wordmark (DES-103)", () => {
    const mail = emailLayout({ html: "<p>Body</p>", text: "Body" });
    expect(mail.html).toContain("I-BRANDZ");
    expect(mail.html).toContain("letter-spacing:0.12em");
    expect(mail.html).toContain("#141414");
    expect(mail.html).toContain("<p>Body</p>");
    expect(mail.text).toBe("I-BRANDZ\n\nBody\n");
  });

  it("FR-ORD-008: escapes customer text put into an email", () => {
    expect(escapeHtml(`<a href="x">'&'</a>`)).toBe("&lt;a href=&quot;x&quot;&gt;&#39;&amp;&#39;&lt;/a&gt;");
  });
});
