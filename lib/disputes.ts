import { randomInt } from "node:crypto";
import { now } from "@/lib/clock";
import { buildFootprint } from "@/lib/footprint";
import { ConflictError, NotFoundError } from "@/lib/http";
import { FINANCIAL_KINDS } from "@/lib/institutions";
import { getStore } from "@/lib/store";
import type { Alert, AlertResponse, Dispute, Institution, RecordRef } from "@/lib/types";

/** Which institutions receive a "This was not me" case. */
export function routeDispute(ref: RecordRef, requesterKind: string | null): Institution[] {
  switch (ref.type) {
    case "verification":
      return requesterKind && FINANCIAL_KINDS.has(requesterKind) ? ["MOI", "NBC"] : ["MOI"];
    case "organization":
      return ["MOC"];
    case "vehicle":
      return ["MPWT"];
    case "application":
      return ["MOI"];
    case "payment":
      return ["MLVT"];
  }
}

const ALPHABET = "ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789";

export function newCaseId(): string {
  let id = "CT-";
  for (let i = 0; i < 6; i++) id += ALPHABET[randomInt(ALPHABET.length)];
  return id;
}

async function requesterOf(alert: Alert): Promise<{ name: string | null; kind: string | null }> {
  if (alert.recordRef.type !== "verification") return { name: null, kind: null };
  const footprint = await buildFootprint(alert.personId);
  const check = footprint?.checks.find((c) => c.id === alert.recordRef.id);
  return { name: check?.requesterName ?? null, kind: check?.requesterKind ?? null };
}

/** "It was me" closes the alert; "This was not me" opens a case routed to the right institutions. */
export async function respondToAlert(alert: Alert, response: AlertResponse, reason?: string): Promise<{ caseId: string | null }> {
  if (alert.response !== null) throw new ConflictError("This alert was already answered");
  const store = getStore();
  let dispute: Dispute | null = null;
  let caseId: string | null = null;
  // One case per record: a second alert about the same check joins the existing case.
  const existing = response === "not_me" ? await store.disputeForRecord(alert.personId, alert.recordRef) : null;
  if (existing) {
    caseId = existing.caseId;
  } else if (response === "not_me") {
    const requester = await requesterOf(alert);
    const routedTo = routeDispute(alert.recordRef, requester.kind);
    const at = now().toISOString();
    dispute = {
      caseId: newCaseId(),
      personId: alert.personId,
      alertId: alert.id,
      recordRef: alert.recordRef,
      requesterName: requester.name,
      reason: reason?.trim() ? reason.trim().slice(0, 500) : null,
      routedTo,
      status: "ROUTED",
      createdAt: at,
      history: [
        { at, status: "RECEIVED", note: "Report received" },
        { at, status: "ROUTED", note: `Sent to ${routedTo.join(", ")}` },
      ],
    };
    caseId = dispute.caseId;
  }
  const ok = await store.recordResponse(alert.id, response, caseId, dispute);
  if (!ok) throw new ConflictError("This alert was already answered");
  return { caseId };
}

export async function getAlertOr404(alertId: string): Promise<Alert> {
  const alert = await getStore().getAlert(alertId);
  if (!alert) throw new NotFoundError("Alert not found");
  return alert;
}
