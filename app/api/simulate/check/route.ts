import { fixtureAlerts, fixtureSimulatedCheck } from "@/lib/fixtures";
import { BadRequestError, isObject, readJson, withErrors } from "@/lib/http";
import type { SimulateCheckResult } from "@/lib/types";

// V0 stub: validates the body and returns a sample check + alerts. V3 stores the check and runs the rules.
export async function POST(req: Request) {
  return withErrors(async () => {
    const body = await readJson(req);
    if (
      !isObject(body) ||
      typeof body.personId !== "string" ||
      typeof body.requesterId !== "string" ||
      typeof body.faceScore !== "number" ||
      body.faceScore < 0 ||
      body.faceScore > 1
    ) {
      throw new BadRequestError("Body must be { personId, requesterId, faceScore (0-1) }");
    }
    const result: SimulateCheckResult = { check: fixtureSimulatedCheck, newAlerts: fixtureAlerts };
    return Response.json(result);
  });
}
