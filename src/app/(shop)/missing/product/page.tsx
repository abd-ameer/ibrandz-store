import { notFound } from "next/navigation";

// Where src/proxy.ts sends a Draft or unknown product address. It calls notFound() before anything is streamed, so
// the answer is a real HTTP 404 (the product page itself cannot: Cache Components has sent the headers by then).
export default function MissingProduct() {
  notFound();
}
