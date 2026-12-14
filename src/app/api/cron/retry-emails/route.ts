import { withCronSecret } from "@/core/cron/guard";
import { retryEmails } from "@/core/email";

export const POST = withCronSecret(async () => Response.json(await retryEmails()));
