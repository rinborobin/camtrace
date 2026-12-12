import { BadRequestError, isObject, readJson, withErrors } from "@/lib/http";
import type { RespondResult } from "@/lib/types";

// V0 stub: validates the body; not_me returns a sample case ID. V2 creates a real dispute.
export async function POST(req: Request, _ctx: RouteContext<"/api/alerts/[alertId]/respond">) {
  return withErrors(async () => {
    const body = await readJson(req);
    if (!isObject(body) || (body.response !== "me" && body.response !== "not_me")) {
      throw new BadRequestError('response must be "me" or "not_me"');
    }
    const result: RespondResult = { caseId: body.response === "not_me" ? "CT-DEMO01" : null };
    return Response.json(result);
  });
}
