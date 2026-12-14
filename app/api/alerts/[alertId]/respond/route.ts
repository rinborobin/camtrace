import { getAlertOr404, respondToAlert } from "@/lib/disputes";
import { BadRequestError, isObject, readJson, withErrors } from "@/lib/http";
import { requireCitizenAccess, requireSession } from "@/lib/session";
import type { RespondResult } from "@/lib/types";

export async function POST(req: Request, ctx: RouteContext<"/api/alerts/[alertId]/respond">) {
  return withErrors(async () => {
    const { alertId } = await ctx.params;
    await requireSession(req);
    const body = await readJson(req);
    if (!isObject(body) || (body.response !== "me" && body.response !== "not_me")) {
      throw new BadRequestError('response must be "me" or "not_me"');
    }
    if (body.reason !== undefined && typeof body.reason !== "string") throw new BadRequestError("reason must be text");
    const alert = await getAlertOr404(alertId);
    await requireCitizenAccess(req, alert.personId);
    const result: RespondResult = await respondToAlert(alert, body.response, body.reason as string | undefined);
    return Response.json(result);
  });
}
