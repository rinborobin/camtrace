import { beforeEach, describe, expect, it } from "vitest";
import { getStore } from "@/lib/store";
import type { Dispute, RuleHit } from "@/lib/types";

const hit = (id: string, rule: RuleHit["rule"] = "used_after_lost"): RuleHit => ({
  rule,
  level: "high",
  title: "t",
  detail: "d",
  recordRef: { type: "verification", id },
});

const dispute = (alertId: string, caseId = "CT-AAAAAA"): Dispute => ({
  caseId,
  personId: "p-dara",
  alertId,
  recordRef: { type: "verification", id: "v1" },
  requesterName: "Wallet X",
  reason: null,
  routedTo: ["MOI", "NBC"],
  status: "ROUTED",
  createdAt: "2026-12-13T09:00:00.000Z",
  history: [{ at: "2026-12-13T09:00:00.000Z", status: "RECEIVED", note: "Report received" }],
});

beforeEach(() => getStore().reset());

describe("SqliteStore alerts", () => {
  it("creates an alert once per rule + record", async () => {
    const store = getStore();
    const first = await store.upsertAlerts("p-dara", [hit("v1"), hit("v1", "failed_face_match")]);
    expect(first.created).toHaveLength(2);
    const second = await store.upsertAlerts("p-dara", [hit("v1"), hit("v1", "failed_face_match")]);
    expect(second.created).toEqual([]);
    expect(second.all).toHaveLength(2);
    expect(second.all[0]).toMatchObject({ personId: "p-dara", key: expect.stringMatching(/:verification:v1$/), response: null, caseId: null });
  });

  it("keeps each person's alerts separate", async () => {
    const store = getStore();
    await store.upsertAlerts("p-dara", [hit("v1")]);
    await store.upsertAlerts("p-sokha", [hit("v1")]);
    expect(await store.listAlerts("p-dara")).toHaveLength(1);
    expect(await store.listAlerts("p-sokha")).toHaveLength(1);
  });

  it("records a response and its dispute once; a second response is refused", async () => {
    const store = getStore();
    const { created } = await store.upsertAlerts("p-dara", [hit("v1")]);
    expect(await store.recordResponse(created[0].id, "not_me", "CT-AAAAAA", dispute(created[0].id))).toBe(true);
    expect(await store.recordResponse(created[0].id, "not_me", "CT-BBBBBB", dispute(created[0].id, "CT-BBBBBB"))).toBe(false);
    expect(await store.getAlert(created[0].id)).toMatchObject({ response: "not_me", caseId: "CT-AAAAAA" });
    expect(await store.allDisputes()).toHaveLength(1);
    expect(await store.getDispute("CT-AAAAAA")).toMatchObject({ routedTo: ["MOI", "NBC"], history: [{ status: "RECEIVED" }] });
  });

  it("records 'me' with no dispute", async () => {
    const store = getStore();
    const { created } = await store.upsertAlerts("p-dara", [hit("v1")]);
    expect(await store.recordResponse(created[0].id, "me", null, null)).toBe(true);
    expect(await store.getAlert(created[0].id)).toMatchObject({ response: "me", caseId: null });
    expect(await store.disputesForPerson("p-dara")).toEqual([]);
  });
});
