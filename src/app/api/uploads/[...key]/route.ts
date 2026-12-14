// Serves photos saved by the local disk adapter (tests and CI, NFR-STOR-001). With Cloudinary this is always 404.
import { readLocalUpload, StorageError } from "@/core/storage";

export async function GET(_request: Request, context: { params: Promise<{ key: string[] }> }) {
  const { key } = await context.params;
  try {
    const file = await readLocalUpload(key.join("/"));
    if (!file) return new Response("Not found", { status: 404 });
    return new Response(new Uint8Array(file.bytes), {
      headers: { "Content-Type": file.contentType, "X-Content-Type-Options": "nosniff" },
    });
  } catch (error) {
    if (error instanceof StorageError) return new Response("Not found", { status: 404 });
    throw error;
  }
}
