import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import * as check from "@/app/api/simulate/check/route";
import * as reset from "@/app/api/simulate/reset/route";
import { refreshAlerts } from "@/lib/alerts";
import { setClock } from "@/lib/clock";
import { buildFootprint } from "@/lib/footprint";
import { resetMockSource } from "@/lib/source-select";
import { getStore } from "@/lib/store";
import { citizen, post } from "../helpers/http";

beforeEach(async () => {
  vi.stubEnv("USE_MOCK", "true");
  setClock(() => new Date("2026-12-13T09:00:00Z"));
  resetMockSource();
  await getStore().reset();
});
afterEach(() => {
  setClock(null);
  vi.unstubAllEnvs();
});

const simulate = async (body: unknown, as = "p-sokha") => check.POST(post("/api/simulate/check", body, await citizen(as)));

describe("POST /api/simulate/check", () => {
  it("a low-score Wallet X check on Dara's lost ID creates both red alerts for that check", async () => {
    await refreshAlerts("p-dara"); // seeded alerts already seen
    const res = await simulate({ personId: "p-dara", requesterId: "org-wallet-x", faceScore: 0.42 });
    expect(res.status).toBe(200);
    const { check: c, newAlerts } = await res.json();
    expect(c).toMatchObject({ person_id: "p-dara", requester_id: "org-wallet-x", requesterName: "Wallet X", simulated: true, face_moi_score: 0.42, document_id: "d-dara-1" });
    expect(c.id).toMatch(/^sim-/);
    expect(newAlerts.map((a: { rule: string }) => a.rule).sort()).toEqual(["failed_face_match", "used_after_lost"]);
    expect(newAlerts.every((a: { recordRef: { id: string } }) => a.recordRef.id === c.id)).toBe(true);
    expect(newAlerts.find((a: { rule: string }) => a.rule === "failed_face_match").detail).toBe("Checked on 13 Dec 2026. Face match 0.42.");
    expect((await buildFootprint("p-dara"))?.checks[0]).toMatchObject({ id: c.id, simulated: true });
  });

  it("a good check on a clean ID creates no alerts", async () => {
    const { newAlerts } = await (await simulate({ personId: "p-sokha", requesterId: "org-angkor-bank", faceScore: 0.95 })).json();
    expect(newAlerts).toEqual([]);
  });

  it("validates the body and the people involved", async () => {
    expect((await simulate({ personId: "p-sokha", requesterId: "org-wallet-x", faceScore: 1.5 })).status).toBe(400);
    expect((await simulate({ personId: "p-sokha" })).status).toBe(400);
    expect((await simulate({ personId: "p-sokha", requesterId: "org-nope", faceScore: 0.5 })).status).toBe(404);
    expect((await simulate({ personId: "nope", requesterId: "org-wallet-x", faceScore: 0.5 })).status).toBe(404);
  });

  it("needs a session", async () => {
    expect((await check.POST(post("/api/simulate/check", { personId: "p-sokha", requesterId: "org-wallet-x", faceScore: 0.5 }))).status).toBe(401);
  });
});

describe("POST /api/simulate/reset", () => {
  it("is refused unless ALLOW_DEMO_RESET=true", async () => {
    expect((await reset.POST(post("/api/simulate/reset", {}))).status).toBe(403);
  });

  it("clears simulated checks, alerts and cases", async () => {
    vi.stubEnv("ALLOW_DEMO_RESET", "true");
    await simulate({ personId: "p-sokha", requesterId: "org-wallet-x", faceScore: 0.3 });
    expect((await refreshAlerts("p-sokha"))?.alerts.length).toBeGreaterThan(0);
    expect((await reset.POST(post("/api/simulate/reset", {}))).status).toBe(200);
    expect((await refreshAlerts("p-sokha"))?.alerts).toEqual([]);
    expect(await getStore().simulatedChecks("p-sokha")).toEqual([]);
  });
});
