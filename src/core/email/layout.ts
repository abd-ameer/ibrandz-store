// The one base layout every email template reuses. The wordmark is the DES-103 text placeholder
// until the logo files arrive. Email clients may not have Geist, so Arial is the fallback.

const BLACK = "#141414";
const FONT = "Geist, Arial, Helvetica, sans-serif";

/** For any customer or staff-typed text put into an email's HTML. */
export function escapeHtml(value: string): string {
  return value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
}

/** `html` is trusted markup from a template (escape values with escapeHtml); `text` is its plain twin. */
export function emailLayout(body: { html: string; text: string }): { html: string; text: string } {
  return {
    html: `<!doctype html>
<html lang="en">
<head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"></head>
<body style="margin:0;padding:0;background:#ffffff;color:${BLACK};font-family:${FONT};font-size:16px;line-height:1.5">
<div style="max-width:560px;margin:0 auto;padding:24px 16px">
<div style="font-weight:700;font-size:20px;letter-spacing:0.12em;text-transform:uppercase;padding-bottom:16px;border-bottom:1px solid ${BLACK}">I-BRANDZ</div>
${body.html}
</div>
</body>
</html>
`,
    text: `I-BRANDZ\n\n${body.text}\n`,
  };
}
