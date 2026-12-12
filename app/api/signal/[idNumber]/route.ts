import { BadRequestError, ForbiddenError, UnauthorizedError, withErrors } from "@/lib/http";
import { getSession } from "@/lib/session";
import { getSignal, hashIdNumber, institutionForApiKey } from "@/lib/signal";
import { getStore } from "@/lib/store";

/** Disputed-ID signal for banks: a bank session (bank screen) or an `x-api-key` header (bank systems). */
export async function GET(req: Request, ctx: RouteContext<"/api/signal/[idNumber]">) {
  return withErrors(async () => {
    const { idNumber } = await ctx.params;
    let institution = institutionForApiKey(req.headers.get("x-api-key"));
    if (!institution) {
      const session = await getSession(req);
      if (!session) throw new UnauthorizedError("Send a bank API key (x-api-key) or log in as a bank");
      if (session.role !== "bank") throw new ForbiddenError("Banks only");
      institution = session.institution;
    }
    const value = decodeURIComponent(idNumber).trim();
    if (!value || value.length > 64) throw new BadRequestError("ID number must be 1-64 characters");
    const signal = await getSignal(value);
    await getStore().logSignalCheck(institution, hashIdNumber(value), signal.status);
    return Response.json(signal);
  });
}
