import "server-only";
import { createHash, timingSafeEqual } from "node:crypto";
import { env } from "../env";

// Hashing first gives both sides the same length, so the compare takes the same time for any guess.
const digest = (value: string) => createHash("sha256").update(value).digest();

/** Wraps a POST route under src/app/api/cron: 401 unless `Authorization: Bearer <CRON_SECRET>` (NFR-TECH-001). */
export function withCronSecret(handler: (request: Request) => Response | Promise<Response>) {
  return async (request: Request): Promise<Response> => {
    const given = request.headers.get("authorization") ?? "";
    if (!timingSafeEqual(digest(given), digest(`Bearer ${env().CRON_SECRET}`))) {
      return new Response("Unauthorized", { status: 401 });
    }
    return handler(request);
  };
}
