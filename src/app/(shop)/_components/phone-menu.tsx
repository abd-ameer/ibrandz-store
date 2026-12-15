"use client";

import { ArrowLeft, ChevronRight, Menu } from "lucide-react";
import Link from "next/link";
import { useRef } from "react";
import type { ShopCategory } from "@/core/shop/categories";
import { categoryPath } from "@/core/shop/paths";
import { ContactLinks } from "./contact-links";
import { EXCHANGES_PATH, SOCIAL_LINKS, TRACK_PATH } from "./shop-content";

// DES-080: full-screen white panel that slides in from the right. A modal <dialog>, so focus stays inside,
// Escape closes it and focus goes back to the menu button. Only the button is hidden on a laptop: hiding an
// open modal dialog (a tablet turned sideways) would leave the page unable to take taps.
const small = "flex min-h-tap items-center text-ui hover:underline";

export function PhoneMenu({ categories }: Readonly<{ categories: ShopCategory[] }>) {
  const dialog = useRef<HTMLDialogElement>(null);
  const close = () => dialog.current?.close();

  return (
    <>
      <button
        type="button"
        onClick={() => dialog.current?.showModal()}
        aria-label="Open menu"
        aria-haspopup="dialog"
        className="-ml-3 flex size-tap cursor-pointer items-center justify-center focus-visible:outline-2 focus-visible:outline-current lg:hidden"
      >
        <Menu size={20} strokeWidth={1.25} aria-hidden />
      </button>

      <dialog
        ref={dialog}
        aria-label="Menu"
        className="fixed inset-0 m-0 h-dvh max-h-none w-full max-w-none translate-x-full overflow-y-auto bg-white p-0 text-black transition-[translate,display,overlay] transition-discrete duration-(--dur-drawer) ease-drawer open:translate-x-0 starting:open:translate-x-full"
      >
        <div className="flex flex-col gap-6 px-gutter py-3">
          <button
            type="button"
            onClick={close}
            className="flex min-h-tap cursor-pointer items-center gap-2 self-start text-ui"
          >
            <ArrowLeft size={16} strokeWidth={1.25} aria-hidden />
            Close
          </button>

          {categories.length > 0 && (
            <nav aria-label="Categories">
              <ul>
                {categories.map((category) => (
                  <li key={category.id}>
                    <Link
                      href={categoryPath(category.slug)}
                      onClick={close}
                      className="flex min-h-12 items-center justify-between gap-3 py-2 text-menu font-medium tracking-tight"
                    >
                      <span className="min-w-0 break-words">{category.name}</span>
                      <ChevronRight size={16} strokeWidth={1.25} className="shrink-0" aria-hidden />
                    </Link>
                  </li>
                ))}
              </ul>
            </nav>
          )}

          <div>
            <Link href={TRACK_PATH} onClick={close} className={small}>
              Track my order
            </Link>
            <Link href={EXCHANGES_PATH} onClick={close} className={small}>
              Exchanges &amp; returns
            </Link>
            <details>
              <summary className={`${small} cursor-pointer list-none`}>Contact us</summary>
              <div className="pl-3 text-ui">
                <ContactLinks />
              </div>
            </details>
          </div>

          <ul className="flex flex-wrap gap-x-6">
            {SOCIAL_LINKS.map((social) => (
              <li key={social.name}>
                <a href={social.href} target="_blank" rel="noopener" className={small}>
                  {social.name}
                </a>
              </li>
            ))}
          </ul>
        </div>
      </dialog>
    </>
  );
}
