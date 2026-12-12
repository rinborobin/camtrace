import { randomUUID } from "node:crypto";
import { refreshAlerts } from "@/lib/alerts";
import { now } from "@/lib/clock";
import { BadRequestError, isObject, NotFoundError, readJson, withErrors } from "@/lib/http";
import { findDemoInstitution } from "@/lib/institutions";
import { requireSession } from "@/lib/session";
import { getDataSource } from "@/lib/source-select";
import { getStore } from "@/lib/store";
import type { CheckItem, SimulateCheckResult, Verification } from "@/lib/types";

/**
 * Demo only: pretend an institution just ran an eKYC check on this person's ID.
 * Stands in for the proposed CamDX IDENTITY_CHECKED event (the sandbox has no banks).
 */
export async function POST(req: Request) {
  return withErrors(async () => {
    await requireSession(req);
    const body = await readJson(req);
    if (
      !isObject(body) ||
      typeof body.personId !== "string" ||
      typeof body.requesterId !== "string" ||
      typeof body.faceScore !== "number" ||
      !(body.faceScore >= 0 && body.faceScore <= 1)
    ) {
      throw new BadRequestError("Body must be { personId, requesterId, faceScore (0-1) }");
    }
    const { personId, requesterId, faceScore } = body as { personId: string; requesterId: string; faceScore: number };

    const src = getDataSource(personId);
    const person = await src.getPerson(personId);
    if (!person) throw new NotFoundError("Person not found");
    const requester = findDemoInstitution(requesterId) ?? (await src.getOrganization(requesterId).catch(() => null));
    if (!requester) throw new NotFoundError("Requester not found");

    const documents = await src.getDocuments(personId);
    const document = documents.find((d) => d.document_type === "NATIONAL_ID") ?? documents[0];
    const verification: Verification = {
      id: "sim-" + randomUUID(),
      person_id: personId,
      requester_id: requesterId,
      check_type: "INFO_FACE_IDCARD",
      checked_at: now().toISOString(),
      score: faceScore,
      face_moi_score: faceScore,
      liveness_score: null,
      incorrect_fields: [],
      document_id: document?.id,
    };
    await getStore().addSimulatedCheck(verification);
    const refreshed = await refreshAlerts(personId);

    const check: CheckItem = { ...verification, requesterName: requester.legal_name, requesterKind: requester.kind, simulated: true };
    const newAlerts = (refreshed?.created ?? []).filter((a) => a.recordRef.id === verification.id);
    const result: SimulateCheckResult = { check, newAlerts };
    return Response.json(result);
  });
}
