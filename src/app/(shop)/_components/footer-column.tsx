"use client";

import { ChevronDown } from "lucide-react";
import { useId, useState, type ReactNode } from "react";

// 11 §5.7: on a phone each column is an accordion with a 44 px title row; on a laptop it is always open.
export function FooterColumn({ title, children }: Readonly<{ title: string; children: ReactNode }>) {
  const [open, setOpen] = useState(false);
  const id = useId();
  return (
    <div>
      <h2 className="text-label font-medium text-grey-text">
        <button
          type="button"
          aria-expanded={open}
          aria-controls={id}
          onClick={() => setOpen(!open)}
          className="flex min-h-tap w-full cursor-pointer items-center justify-between lg:hidden"
        >
          {title}
          <ChevronDown size={16} strokeWidth={1.25} className={open ? "rotate-180" : ""} aria-hidden />
        </button>
        <span className="hidden min-h-tap items-center lg:flex">{title}</span>
      </h2>
      <div id={id} className={`${open ? "block" : "hidden"} lg:block`}>
        {children}
      </div>
    </div>
  );
}
