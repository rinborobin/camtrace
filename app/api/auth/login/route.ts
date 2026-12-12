import { BadRequestError, isObject, readJson, withErrors } from "@/lib/http";
import type { Session } from "@/lib/types";

// V0 stub: echoes the requested session. V1 validates it and sets the session cookie.
export async function POST(req: Request) {
  return withErrors(async () => {
    const body = await readJson(req);
    if (!isObject(body)) throw new BadRequestError("Body must be an object");
    let session: Session;
    if (body.role === "citizen" && typeof body.personId === "string" && body.personId) {
      session = { role: "citizen", personId: body.personId };
    } else if (body.role === "bank") {
      session = { role: "bank", institution: "Demo Bank" };
    } else if (body.role === "nbc") {
      session = { role: "nbc" };
    } else {
      throw new BadRequestError('role must be "citizen" (with personId), "bank" or "nbc"');
    }
    return Response.json(session);
  });
}
