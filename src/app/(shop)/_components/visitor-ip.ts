/** The visitor's IP: the first value of x-forwarded-for. Nothing host-specific (DEC-186). */
export function visitorIp(h: Headers): string | null {
  return h.get("x-forwarded-for")?.split(",")[0]?.trim() || null;
}
