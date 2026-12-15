"use client";

import { usePathname } from "next/navigation";
import { useSyncExternalStore } from "react";
import type { ShopCategory } from "@/core/shop/categories";
import { HeaderView } from "./header-view";

// DES-011: transparent with white text on the home page only, while an element marked data-hero is behind
// the header. Everywhere else, and before the script has run, white with black text.

function watchPage(onChange: () => void) {
  window.addEventListener("scroll", onChange, { passive: true });
  window.addEventListener("resize", onChange);
  // The hero may stream in after the header, and Next.js shows a kept page again by changing its style.
  const observer = new MutationObserver(onChange);
  observer.observe(document.body, { childList: true, subtree: true, attributeFilter: ["style"] });
  return () => {
    window.removeEventListener("scroll", onChange);
    window.removeEventListener("resize", onChange);
    observer.disconnect();
  };
}

function heroIsBehindHeader(): boolean {
  const hero = document.querySelector("[data-hero]");
  const header = document.querySelector<HTMLElement>("[data-shop-header]");
  if (!hero || !header) return false;
  return hero.getBoundingClientRect().bottom > header.offsetHeight;
}

export function Header({ categories }: Readonly<{ categories: ShopCategory[] }>) {
  const home = usePathname() === "/";
  const overHero = useSyncExternalStore(watchPage, heroIsBehindHeader, () => false);
  return <HeaderView categories={categories} transparent={home && overHero} />;
}
