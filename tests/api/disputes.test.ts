import { afterEach, beforeEach, describe, expect, it } from "vitest";
import * as respond from "@/app/api/alerts/[alertId]/respond/route";
import * as dispute from "@/app/api/disputes/[caseId]/route";
import * as alerts from "@/app/api/people/[personId]/alerts/route";
import { setClock } from "@/lib/clock";
import { resetMockSource } from "@/lib/source-select";
import { getStore } from "@/lib/store";
import type { Alert } from "@/lib/types";
import { citizen, ctx, get, post } from "../helpers/http";

beforeEach(async () => {
  setClock(() => new Date("2026-12-13T09:00:00Z"));
  resetMockSource();
  await getStore().reset();
});
afterEach(() => setClock(null));

async function alertsFor(personId: string, as = personId): Promise<Alert[]> {
  const res = await alerts.GET(get(`/api/people/${personId}/alerts`, await citizen(as)), ctx({ personId }));
  expect(res.status).toBe(200);
  return res.json();
}

async function answer(alertId: string, body: unknown, as: string) {
  return respond.POST(post(`/api/alerts/${alertId}/respond`, body, await citizen(as)), ctx({ alertId }));
}

describe("GET /api/people/:personId/alerts", () => {
  it("returns Dara's alerts and refreshes without duplicates", async () => {
    expect(await alertsFor("p-dara")).toHaveLength(2);
    expect(await alertsFor("p-dara")).toHaveLength(2);
  });

  it("401 anonymous, 403 for someone else, 200 for a guardian", async () => {
    expect((await alerts.GET(get("/api/people/p-dara/alerts"), ctx({ personId: "p-dara" }))).status).toBe(401);
    expect((await alerts.GET(get("/api/people/p-dara/alerts", await citizen("p-sokha")), ctx({ personId: "p-dara" }))).status).toBe(403);
    expect(await alertsFor("p-srey", "p-rithy")).toHaveLength(2);
  });
});

describe("POST /api/alerts/:alertId/respond", () => {
  it("'not me' opens a case routed to MOI and NBC for an e-wallet check", async () => {
    const [a] = (await alertsFor("p-dara")).filter((x) => x.rule === "used_after_lost");
    const res = await answer(a.id, { response: "not_me", reason: "I lost this ID" }, "p-dara");
    expect(res.status).toBe(200);
    const { caseId } = await res.json();
    expect(caseId).toMatch(/^CT-[A-Z0-9]{6}$/);
    const d = await (await dispute.GET(get(`/api/disputes/${caseId}`, await citizen("p-dara")), ctx({ caseId }))).json();
    expect(d).toMatchObject({ caseId, personId: "p-dara", routedTo: ["MOI", "NBC"], status: "ROUTED", requesterName: "Wallet X", reason: "I lost this ID" });
    expect(d.history.map((h: { status: string }) => h.status)).toEqual(["RECEIVED", "ROUTED"]);
    expect(d.history[1].note).toBe("Sent to MOI, NBC");
    expect((await alertsFor("p-dara")).find((x) => x.id === a.id)).toMatchObject({ response: "not_me", caseId });
  });

  it("'it was me' closes the alert without a case", async () => {
    const [a] = await alertsFor("p-dara");
    const res = await answer(a.id, { response: "me" }, "p-dara");
    expect(await res.json()).toEqual({ caseId: null });
    expect(await getStore().disputesForPerson("p-dara")).toEqual([]);
  });

  it("a guardian can report for the person they look after; company cases go to MOC", async () => {
    const [ghost] = (await alertsFor("p-srey", "p-rithy")).filter((x) => x.rule === "ghost_company");
    const { caseId } = await (await answer(ghost.id, { response: "not_me" }, "p-rithy")).json();
    expect((await getStore().getDispute(caseId))?.routedTo).toEqual(["MOC"]);
  });

  it("409 on a second answer, 404 for an unknown alert, 400 for a bad body, 403 for someone else", async () => {
    const [a] = await alertsFor("p-dara");
    await answer(a.id, { response: "not_me" }, "p-dara");
    expect((await answer(a.id, { response: "not_me" }, "p-dara")).status).toBe(409);
    expect(await getStore().allDisputes()).toHaveLength(1);
    expect((await answer("al-nope", { response: "me" }, "p-dara")).status).toBe(404);
    const [b] = (await alertsFor("p-dara")).filter((x) => x.response === null);
    expect((await answer(b.id, { response: "maybe" }, "p-dara")).status).toBe(400);
    expect((await answer(b.id, { response: "me" }, "p-sokha")).status).toBe(403);
  });
});

describe("GET /api/disputes/:caseId", () => {
  it("404 unknown case, 403 someone else's case", async () => {
    expect((await dispute.GET(get("/api/disputes/CT-NOPE00", await citizen("p-dara")), ctx({ caseId: "CT-NOPE00" }))).status).toBe(404);
    const [a] = await alertsFor("p-dara");
    const { caseId } = await (await answer(a.id, { response: "not_me" }, "p-dara")).json();
    expect((await dispute.GET(get(`/api/disputes/${caseId}`, await citizen("p-sokha")), ctx({ caseId }))).status).toBe(403);
  });
});
