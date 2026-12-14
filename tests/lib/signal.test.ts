import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import * as alertsRoute from "@/app/api/people/[personId]/alerts/route";
import * as respond from "@/app/api/alerts/[alertId]/respond/route";
import * as signalRoute from "@/app/api/signal/[idNumber]/route";
import { setClock } from "@/lib/clock";
import { getSignal } from "@/lib/signal";
import { resetMockSource } from "@/lib/source-select";
import { getStore } from "@/lib/store";
import type { Alert } from "@/lib/types";
import { citizen, cookieFor, ctx, get, post } from "../helpers/http";

beforeEach(async () => {
  vi.stubEnv("USE_MOCK", "true"); // offline cast: p-dara, p-sokha, p-srey, p-rithy
  vi.stubEnv("BANK_API_KEYS", "test-key-123:Test Bank,other-key:Other Bank");
  setClock(() => new Date("2026-12-13T09:00:00Z"));
  resetMockSource();
  await getStore().reset();
});
afterEach(() => {
  setClock(null);
  vi.unstubAllEnvs();
});

async function daraSaysNotMe(): Promise<string> {
  const list: Alert[] = await (await alertsRoute.GET(get("/api/people/p-dara/alerts", await citizen("p-dara")), ctx({ personId: "p-dara" }))).json();
  const alertId = list[0].id;
  const res = await respond.POST(post(`/api/alerts/${alertId}/respond`, { response: "not_me" }, await citizen("p-dara")), ctx({ alertId }));
  return (await getStore().getDispute((await res.json()).caseId))!.createdAt;
}

describe("getSignal", () => {
  it("Sokha's ID is CLEAR, with no since", async () => {
    expect(await getSignal("010000001")).toEqual({ status: "CLEAR" });
  });

  it("Dara's ID is LOST from the lost-report date, then DISPUTED after 'not me'", async () => {
    expect(await getSignal("010000002")).toEqual({ status: "LOST", since: "2026-12-06T09:00:00.000Z" });
    const disputedAt = await daraSaysNotMe();
    expect(await getSignal("010000002")).toEqual({ status: "DISPUTED", since: disputedAt });
  });

  it("an unknown number is CLEAR (no hint whether the person exists)", async () => {
    expect(await getSignal("999999999")).toEqual({ status: "CLEAR" });
  });
});

describe("GET /api/signal/:idNumber", () => {
  const call = (idNumber: string, headers: Record<string, string> = {}) =>
    signalRoute.GET(get(`/api/signal/${idNumber}`, headers), ctx({ idNumber }));

  it("needs an API key or a bank session", async () => {
    expect((await call("010000002")).status).toBe(401);
    expect((await call("010000002", { "x-api-key": "wrong" })).status).toBe(401);
    expect((await call("010000002", await citizen("p-dara"))).status).toBe(403);
    expect((await call("010000002", { cookie: await cookieFor({ role: "bank", institution: "Demo Bank" }) })).status).toBe(200);
  });

  it("returns only status and since, and logs a hashed audit row", async () => {
    const res = await call("010000002", { "x-api-key": "test-key-123" });
    const body = await res.json();
    expect(body).toEqual({ status: "LOST", since: "2026-12-06T09:00:00.000Z" });
    const [row] = await getStore().signalChecks();
    expect(row).toMatchObject({ institution: "Test Bank", status: "LOST" });
    expect(row.idNumberHash).toMatch(/^[0-9a-f]{64}$/);
    expect(row.idNumberHash).not.toContain("010000002");
  });

  it("rejects an absurd ID number with 400", async () => {
    expect((await call("x".repeat(65), { "x-api-key": "test-key-123" })).status).toBe(400);
  });
});
