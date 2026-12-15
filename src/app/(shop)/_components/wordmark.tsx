import Link from "next/link";

/** DES-103: text stands in for the logo until the client's files arrive (OQ-058, OQ-059). */
export function Wordmark() {
  return (
    <Link
      href="/"
      className="flex min-h-tap items-center whitespace-nowrap text-[18px] font-bold uppercase tracking-logo focus-visible:outline-2 focus-visible:outline-current"
    >
      I-BRANDZ
    </Link>
  );
}
