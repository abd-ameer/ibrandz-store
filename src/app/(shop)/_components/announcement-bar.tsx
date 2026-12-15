"use client";

import { X } from "lucide-react";
import { useState } from "react";
import { ANNOUNCEMENT_CLOSED_COOKIE } from "./announcement-cookie";

// DES-012. The close X hides the bar for the browser session: a cookie with no expiry, so the server can
// leave the bar out on the next page. It holds no id. Champagne text on black (DES-102).
export function AnnouncementBar({ text }: Readonly<{ text: string }>) {
  const [closed, setClosed] = useState(false);
  if (closed || !text) return null;

  function close() {
    document.cookie = `${ANNOUNCEMENT_CLOSED_COOKIE}=1; path=/; SameSite=Lax`;
    setClosed(true);
  }

  return (
    <div
      data-testid="announcement-bar"
      className="relative z-30 flex h-(--announce-h) items-center justify-center bg-black pr-tap pl-3"
    >
      <p className="truncate text-announce uppercase tracking-[0.08em] text-accent">{text}</p>
      <button
        type="button"
        onClick={close}
        aria-label="Close announcement"
        className="absolute top-1/2 right-0 flex size-tap -translate-y-1/2 cursor-pointer items-center justify-center text-white focus-visible:outline-2 focus-visible:-outline-offset-4 focus-visible:outline-white"
      >
        <X size={16} strokeWidth={1.25} aria-hidden />
      </button>
    </div>
  );
}
