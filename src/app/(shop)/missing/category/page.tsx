import { notFound } from "next/navigation";

// Where src/proxy.ts sends an unknown category address: the shop's "Page not found" with a real HTTP 404.
export default function MissingCategory() {
  notFound();
}
