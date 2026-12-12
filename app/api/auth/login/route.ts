import { isDemoPerson } from "@/lib/demo-people";
import { BadRequestError, isObject, NotFoundError, readJson, withErrors } from "@/lib/http";
import { isHttps, sessionCookie } from "@/lib/session";
import type { Session } from "@/lib/types";

/** Mock CamDigiKey login: pick a demo citizen, or the bank or NBC role. Sets the session cookie. */
export async function POST(req: Request) {
  return withErrors(async () => {
    const body = await readJson(req);
    if (!isObject(body)) throw new BadRequestError("Body must be an object");
    let session: Session;
    if (body.role === "citizen" && typeof body.personId === "string" && body.personId) {
      if (!isDemoPerson(body.personId)) throw new NotFoundError("Not a demo person");
      session = { role: "citizen", personId: body.personId };
    } else if (body.role === "bank") {
      session = { role: "bank", institution: "Demo Bank" };
    } else if (body.role === "nbc") {
      session = { role: "nbc" };
    } else {
      throw new BadRequestError('role must be "citizen" (with personId), "bank" or "nbc"');
    }
    return Response.json(session, { headers: { "set-cookie": await sessionCookie(session, isHttps(req)) } });
  });
}
