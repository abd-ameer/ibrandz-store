import Link from "next/link";

/** notFound() on a customer page: shown inside the shop header and footer. */
export default function ShopNotFound() {
  return (
    <main className="flex flex-col items-center gap-4 px-gutter py-16 text-center">
      <h1 className="text-title font-medium">Page not found</h1>
      <p className="text-body">The page you are looking for is not here.</p>
      <Link href="/" className="flex min-h-tap items-center text-ui underline underline-offset-2">
        Back to the home page
      </Link>
    </main>
  );
}
