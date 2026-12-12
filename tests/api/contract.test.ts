import { describe, expect, it } from "vitest";

import * as login from "@/app/api/auth/login/route";
import * as logout from "@/app/api/auth/logout/route";
import * as me from "@/app/api/auth/me/route";
import * as demoPeople from "@/app/api/demo-people/route";
import * as footprint from "@/app/api/footprint/[personId]/route";
import * as alerts from "@/app/api/people/[personId]/alerts/route";
import * as household from "@/app/api/people/[personId]/household/route";
import * as respond from "@/app/api/alerts/[alertId]/respond/route";
import * as dispute from "@/app/api/disputes/[caseId]/route";
import * as signal from "@/app/api/signal/[idNumber]/route";
import * as simulateCheck from "@/app/api/simulate/check/route";
import * as simulateReset from "@/app/api/simulate/reset/route";
import * as nbc from "@/app/api/nbc/summary/route";

const BASE = "http://localhost:3000";

function get(path: string) {
  return new Request(BASE + path);
}

function post(path: string, body: unknown) {
  return new Request(BASE + path, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify(body),
  });
}

function ctx<T extends Record<string, string>>(params: T) {
  return { params: Promise.resolve(params) };
}

async function ok(res: Response) {
  expect(res.status).toBe(200);
  return res.json();
}

const FOOTPRINT_KEYS = [
  "person",
  "documents",
  "checks",
  "lostReports",
  "businesses",
  "vehicles",
  "employment",
  "payments",
  "applications",
];
const ALERT_KEYS = ["id", "personId", "key", "rule", "level", "title", "detail", "recordRef", "createdAt", "response", "caseId"];
const DISPUTE_KEYS = ["caseId", "personId", "alertId", "recordRef", "requesterName", "reason", "routedTo", "status", "createdAt", "history"];

describe("API contract (V0 stubs)", () => {
  it("POST /api/auth/login returns a session", async () => {
    const body = await ok(await login.POST(post("/api/auth/login", { role: "citizen", personId: "p-dara" })));
    expect(body).toEqual({ role: "citizen", personId: "p-dara" });
  });

  it("POST /api/auth/logout returns ok", async () => {
    expect(await ok(await logout.POST(post("/api/auth/logout", {})))).toEqual({ ok: true });
  });

  it("GET /api/auth/me returns a session", async () => {
    const body = await ok(await me.GET(get("/api/auth/me")));
    expect(["citizen", "bank", "nbc"]).toContain(body.role);
  });

  it("GET /api/demo-people returns people", async () => {
    const body = await ok(await demoPeople.GET(get("/api/demo-people")));
    expect(body.length).toBeGreaterThan(0);
    expect(Object.keys(body[0])).toEqual(expect.arrayContaining(["personId", "name", "nameKh", "story"]));
  });

  it("GET /api/footprint/:personId returns every section", async () => {
    const body = await ok(await footprint.GET(get("/api/footprint/p-dara"), ctx({ personId: "p-dara" })));
    expect(Object.keys(body)).toEqual(expect.arrayContaining(FOOTPRINT_KEYS));
    expect(Object.keys(body.checks[0])).toEqual(expect.arrayContaining(["requesterName", "requesterKind", "simulated"]));
    expect(body.businesses).toBeInstanceOf(Array);
  });

  it("GET /api/people/:personId/alerts returns alerts", async () => {
    const body = await ok(await alerts.GET(get("/api/people/p-dara/alerts"), ctx({ personId: "p-dara" })));
    expect(Object.keys(body[0])).toEqual(expect.arrayContaining(ALERT_KEYS));
  });

  it("GET /api/people/:personId/household returns members", async () => {
    const body = await ok(await household.GET(get("/api/people/p-rithy/household"), ctx({ personId: "p-rithy" })));
    expect(Object.keys(body[0])).toEqual(expect.arrayContaining(["personId", "name", "type", "authorityStatus"]));
  });

  it("POST /api/alerts/:alertId/respond returns a caseId for not_me and null for me", async () => {
    const notMe = await ok(
      await respond.POST(post("/api/alerts/al-1/respond", { response: "not_me" }), ctx({ alertId: "al-1" })),
    );
    expect(notMe.caseId).toMatch(/^CT-[A-Z0-9]{6}$/);
    const itsMe = await ok(await respond.POST(post("/api/alerts/al-1/respond", { response: "me" }), ctx({ alertId: "al-1" })));
    expect(itsMe).toEqual({ caseId: null });
  });

  it("POST /api/alerts/:alertId/respond rejects a bad body with 400", async () => {
    const res = await respond.POST(post("/api/alerts/al-1/respond", { response: "maybe" }), ctx({ alertId: "al-1" }));
    expect(res.status).toBe(400);
    expect(await res.json()).toHaveProperty("error");
  });

  it("GET /api/disputes/:caseId returns a dispute", async () => {
    const body = await ok(await dispute.GET(get("/api/disputes/CT-DEMO01"), ctx({ caseId: "CT-DEMO01" })));
    expect(Object.keys(body)).toEqual(expect.arrayContaining(DISPUTE_KEYS));
  });

  it("GET /api/signal/:idNumber returns only status and since", async () => {
    const body = await ok(await signal.GET(get("/api/signal/010000002"), ctx({ idNumber: "010000002" })));
    expect(["CLEAR", "DISPUTED", "LOST"]).toContain(body.status);
    expect(Object.keys(body).every((k) => k === "status" || k === "since")).toBe(true);
  });

  it("POST /api/simulate/check returns the check and new alerts", async () => {
    const body = await ok(
      await simulateCheck.POST(
        post("/api/simulate/check", { personId: "p-dara", requesterId: "org-wallet-x", faceScore: 0.42 }),
      ),
    );
    expect(body.check.simulated).toBe(true);
    expect(body.newAlerts).toBeInstanceOf(Array);
  });

  it("POST /api/simulate/reset returns ok", async () => {
    expect(await ok(await simulateReset.POST(post("/api/simulate/reset", {})))).toEqual({ ok: true });
  });

  it("GET /api/nbc/summary returns rows", async () => {
    const body = await ok(await nbc.GET(get("/api/nbc/summary")));
    expect(Object.keys(body[0])).toEqual(expect.arrayContaining(["institution", "checks", "disputes", "disputeRate"]));
  });
});
