"use client";

import { useRouter } from "next/navigation";
import { Button } from "@/ui/button";

/** 11 §5.3.2: filters that match nothing. "Clear filters" goes back to the plain category page. */
export function NoMatches({ href }: { href: string }) {
  const router = useRouter();
  return (
    <div className="flex flex-col items-center gap-4 px-gutter pt-16 text-center">
      <p className="text-body">No products match these filters</p>
      <Button variant="secondary" onClick={() => router.push(href)}>
        Clear filters
      </Button>
    </div>
  );
}
