import { refreshAlerts } from "@/lib/alerts";
import { NotFoundError, withErrors } from "@/lib/http";
import { requireCitizenAccess } from "@/lib/session";

/** Alerts for one person, newest first. Also checks for new activity (call on page load and every 60 s). */
export async function GET(req: Request, ctx: RouteContext<"/api/people/[personId]/alerts">) {
  return withErrors(async () => {
    const { personId } = await ctx.params;
    await requireCitizenAccess(req, personId);
    const result = await refreshAlerts(personId);
    if (!result) throw new NotFoundError("Person not found");
    return Response.json(result.alerts);
  });
}
