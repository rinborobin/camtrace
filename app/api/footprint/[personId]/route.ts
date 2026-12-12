import { buildFootprint } from "@/lib/footprint";
import { NotFoundError, withErrors } from "@/lib/http";
import { requireCitizenAccess } from "@/lib/session";

export async function GET(req: Request, ctx: RouteContext<"/api/footprint/[personId]">) {
  return withErrors(async () => {
    const { personId } = await ctx.params;
    await requireCitizenAccess(req, personId);
    const footprint = await buildFootprint(personId);
    if (!footprint) throw new NotFoundError("Person not found");
    return Response.json(footprint);
  });
}
