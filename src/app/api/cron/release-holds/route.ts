import { withCronSecret } from "@/core/cron/guard";
import { releaseExpiredHolds } from "@/core/holds";

// FR-PAY-006: every minute, release stock held by orders whose 10 minutes are up. P5 adds Expired, P6 credit holds.
export const POST = withCronSecret(async () => Response.json(await releaseExpiredHolds()));
