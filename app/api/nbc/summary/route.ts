import { ForbiddenError, withErrors } from "@/lib/http";
import { nbcSummary } from "@/lib/nbc";
import { requireSession } from "@/lib/session";

/** NBC dashboard: disputes by institution. Reads the session first, which also keeps the route dynamic. */
export async function GET(req: Request) {
  return withErrors(async () => {
    const session = await requireSession(req);
    if (session.role !== "nbc") throw new ForbiddenError("NBC only");
    return Response.json(await nbcSummary());
  });
}
