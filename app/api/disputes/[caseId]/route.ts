import { NotFoundError, withErrors } from "@/lib/http";
import { requireCitizenAccess, requireSession } from "@/lib/session";
import { getStore } from "@/lib/store";

export async function GET(req: Request, ctx: RouteContext<"/api/disputes/[caseId]">) {
  return withErrors(async () => {
    const { caseId } = await ctx.params;
    await requireSession(req);
    const dispute = await getStore().getDispute(caseId);
    if (!dispute) throw new NotFoundError("Case not found");
    await requireCitizenAccess(req, dispute.personId);
    return Response.json(dispute);
  });
}
