/**
 * The demo script (CamTrace.md §14), end to end through the route handlers only.
 * Uses the offline cast; the same flow with sandbox people is checked by hand at the V3 checkpoint.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import * as respond from "@/app/api/alerts/[alertId]/respond/route";
import * as login from "@/app/api/auth/login/route";
import * as dispute from "@/app/api/disputes/[caseId]/route";
import * as footprint from "@/app/api/footprint/[personId]/route";
import * as alerts from "@/app/api/people/[personId]/alerts/route";
import * as household from "@/app/api/people/[personId]/household/route";
import * as signal from "@/app/api/signal/[idNumber]/route";
import * as simulate from "@/app/api/simulate/check/route";
import { setClock } from "@/lib/clock";
import { resetMockSource } from "@/lib/source-select";
import { getStore } from "@/lib/store";
import type { Alert, Dispute, Footprint, HouseholdMember, Signal } from "@/lib/types";
import { ctx, get, post } from "./helpers/http";

beforeEach(async () => {
  vi.stubEnv("USE_MOCK", "true");
  vi.stubEnv("BANK_API_KEYS", "demo-bank-key:Demo Bank");
  setClock(() => new Date("2026-12-13T09:00:00Z"));
  resetMockSource();
  await getStore().reset();
});
afterEach(() => {
  setClock(null);
  vi.unstubAllEnvs();
});

/** Log in through the real route and return the cookie header the browser would send. */
async function logIn(personId: string): Promise<{ cookie: string }> {
  const res = await login.POST(post("/api/auth/login", { role: "citizen", personId }));
  expect(res.status).toBe(200);
  return { cookie: res.headers.get("set-cookie")!.split(";")[0] };
}

async function json<T>(res: Response): Promise<T> {
  expect(res.status).toBe(200);
  return res.json() as Promise<T>;
}

const bankChecks = async (idNumber: string) =>
  (await json<Signal>(await signal.GET(get(`/api/signal/${idNumber}`, { "x-api-key": "demo-bank-key" }), ctx({ idNumber })))).status;

const reply = async (alertId: string, response: "me" | "not_me", as: { cookie: string }) =>
  json<{ caseId: string | null }>(await respond.POST(post(`/api/alerts/${alertId}/respond`, { response }, as), ctx({ alertId })));

describe("demo paths", () => {
  it("Sokha: clean footprint, no alerts, bank sees CLEAR", async () => {
    const me = await logIn("p-sokha");
    const fp = await json<Footprint>(await footprint.GET(get("/api/footprint/p-sokha", me), ctx({ personId: "p-sokha" })));
    expect([fp.documents.length, fp.checks.length, fp.vehicles.length]).toEqual([1, 2, 1]);
    expect(await json<Alert[]>(await alerts.GET(get("/api/people/p-sokha/alerts", me), ctx({ personId: "p-sokha" })))).toEqual([]);
    expect(await bankChecks("010000001")).toBe("CLEAR");
  });

  it("Dara: lost ID → simulated Wallet X check → 2 red alerts → 'not me' → bank sees DISPUTED", async () => {
    const me = await logIn("p-dara");
    expect(await bankChecks("010000002")).toBe("LOST");

    const { newAlerts } = await json<{ newAlerts: Alert[] }>(
      await simulate.POST(post("/api/simulate/check", { personId: "p-dara", requesterId: "org-wallet-x", faceScore: 0.42 }, me)),
    );
    expect(newAlerts.map((a) => a.level)).toEqual(["high", "high"]);

    const lost = newAlerts.find((a) => a.rule === "used_after_lost")!;
    const { caseId } = await reply(lost.id, "not_me", me);
    const d = await json<Dispute>(await dispute.GET(get(`/api/disputes/${caseId}`, me), ctx({ caseId: caseId! })));
    expect(d.routedTo).toContain("MOI");
    expect(d.status).toBe("ROUTED");

    expect(await bankChecks("010000002")).toBe("DISPUTED");
  });

  it("Grandma Srey: grandson opens family mode → unknown company → reported to MOC", async () => {
    const rithy = await logIn("p-rithy");
    const members = await json<HouseholdMember[]>(await household.GET(get("/api/people/p-rithy/household", rithy), ctx({ personId: "p-rithy" })));
    expect(members.map((m) => m.personId)).toEqual(["p-srey"]);

    const list = await json<Alert[]>(await alerts.GET(get("/api/people/p-srey/alerts", rithy), ctx({ personId: "p-srey" })));
    expect(list.map((a) => a.rule).sort()).toEqual(["ghost_company", "new_business"]);

    const ghost = list.find((a) => a.rule === "ghost_company")!;
    const { caseId } = await reply(ghost.id, "not_me", rithy);
    expect((await getStore().getDispute(caseId!))?.routedTo).toEqual(["MOC"]);
  });
});
