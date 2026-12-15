import Link from "next/link";

// FR-CAT-011, 11 §5.11: a Draft product or a wrong address. Used by the page's not-found.tsx and by the real-404
// page the proxy sends such addresses to (missing/product).
export function ProductNotFound() {
  return (
    <main className="flex flex-col items-center gap-4 px-gutter py-16 text-center">
      <h1 className="text-title font-medium">Product not found</h1>
      <p className="text-body">This product is not available.</p>
      <Link
        href="/"
        className="inline-flex h-btn items-center justify-center bg-black px-6 text-ui font-medium text-white uppercase hover:bg-black-hover focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-black"
      >
        Back to the home page
      </Link>
    </main>
  );
}
