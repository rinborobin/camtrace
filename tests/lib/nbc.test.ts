import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import * as nbcRoute from "@/app/api/nbc/summary/route";
import * as alertsRoute from "@/app/api/people/[personId]/alerts/route";
import * as respond from "@/app/api/alerts/[alertId]/respond/route";
import * as simulate from "@/app/api/simulate/check/route";
import { setClock } from "@/lib/clock";
import { nbcSummary } from "@/lib/nbc";
import { resetMockSource } from "@/lib/source-select";
import { getStore } from "@/lib/store";
import type { Alert, NbcRow } from "@/lib/types";
import { citizen, cookieFor, get, post } from "../helpers/http";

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

async function daraFlow() {
  const me = await citizen("p-dara");
  const { newAlerts } = await (
    await simulate.POST(post("/api/simulate/check", { personId: "p-dara", requesterId: "org-wallet-x", faceScore: 0.42 }, me))
  ).json();
  for (const a of newAlerts as Alert[]) {
    await respond.POST(post(`/api/alerts/${a.id}/respond`, { response: "not_me" }, me), { params: Promise.resolve({ alertId: a.id }) });
  }
}

describe("nbcSummary", () => {
  it("groups checks and disputes by institution, highest dispute rate first", async () => {
    await daraFlow();
    const rows = await nbcSummary();
    expect(rows[0]).toEqual({ institution: "Wallet X", checks: 2, disputes: 1, disputeRate: 0.5 });
    expect(rows.find((r) => r.institution === "Angkor Demo Bank")).toEqual({ institution: "Angkor Demo Bank", checks: 2, disputes: 0, disputeRate: 0 });
  });

  it("does not enroll anyone just by computing the summary", async () => {
    await nbcSummary();
    expect(await getStore().enrolled()).toEqual([]);
  });
});

describe("GET /api/nbc/summary", () => {
  it("is for NBC only", async () => {
    expect((await nbcRoute.GET(get("/api/nbc/summary"))).status).toBe(401);
    expect((await nbcRoute.GET(get("/api/nbc/summary", await citizen("p-dara")))).status).toBe(403);
    const res = await nbcRoute.GET(get("/api/nbc/summary", { cookie: await cookieFor({ role: "nbc" }) }));
    expect(res.status).toBe(200);
    const rows: NbcRow[] = await res.json();
    expect(rows.map((r) => r.institution)).toEqual(expect.arrayContaining(["Wallet X", "Angkor Demo Bank"]));
  });
});

it("alerts route still works after the summary (sanity)", async () => {
  await nbcSummary();
  const res = await alertsRoute.GET(get("/api/people/p-dara/alerts", await citizen("p-dara")), { params: Promise.resolve({ personId: "p-dara" }) });
  expect(res.status).toBe(200);
});
