/** Regression tests for the V0-V3 review findings. */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import * as alertsRoute from "@/app/api/people/[personId]/alerts/route";
import * as login from "@/app/api/auth/login/route";
import * as respond from "@/app/api/alerts/[alertId]/respond/route";
import * as signalRoute from "@/app/api/signal/[idNumber]/route";
import { CamdxError, camdxGet, clearCamdxCache } from "@/lib/camdx";
import { setClock } from "@/lib/clock";
import { MockSource } from "@/lib/mock/source";
import { createSeed } from "@/lib/mock/seed";
import * as select from "@/lib/source-select";
import { getStore } from "@/lib/store";
import type { Alert } from "@/lib/types";
import { citizen, ctx, get, post } from "./helpers/http";

beforeEach(async () => {
  vi.stubEnv("USE_MOCK", "true");
  vi.stubEnv("BANK_API_KEYS", "k1:Test Bank");
  setClock(() => new Date("2026-12-13T09:00:00Z"));
  select.resetMockSource();
  await getStore().reset();
});
afterEach(() => {
  setClock(null);
  vi.restoreAllMocks();
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
});

describe("F1: bank signal never says CLEAR when it couldn't check everyone", () => {
  it("returns 502 when a candidate's records can't be fetched and no document matched", async () => {
    await getStore().enroll("PERSON-0001");
    const mock = new MockSource(createSeed(new Date("2026-12-13T09:00:00Z")));
    vi.spyOn(select, "getDataSource").mockImplementation((id: string) =>
      id === "PERSON-0001"
        ? ({ getDocuments: async () => { throw new CamdxError(0, "CamDX could not be reached"); } } as never)
        : mock,
    );
    const res = await signalRoute.GET(get("/api/signal/DOC-0001", { "x-api-key": "k1" }), ctx({ idNumber: "DOC-0001" }));
    expect(res.status).toBe(502);
  });

  it("still answers when the number is found even if another candidate failed", async () => {
    await getStore().enroll("PERSON-0001");
    const mock = new MockSource(createSeed(new Date("2026-12-13T09:00:00Z")));
    vi.spyOn(select, "getDataSource").mockImplementation((id: string) =>
      id === "PERSON-0001" ? ({ getDocuments: async () => { throw new CamdxError(0, "down"); } } as never) : mock,
    );
    const res = await signalRoute.GET(get("/api/signal/010000002", { "x-api-key": "k1" }), ctx({ idNumber: "010000002" }));
    expect(await res.json()).toMatchObject({ status: "LOST" });
  });
});

describe("F2: unreadable CamDX bodies are upstream errors (502), not 500", () => {
  it("a 200 with an HTML body throws CamdxError", async () => {
    vi.stubEnv("CAMDX_BASE_URL", "https://sandbox.test");
    vi.stubEnv("CAMDX_TOKEN", "camdx_test");
    clearCamdxCache();
    vi.stubGlobal("fetch", vi.fn(async () => new Response("<html>captive portal</html>", { status: 200 })));
    await expect(camdxGet("/moi/open-api/v1/people/PERSON-0001")).rejects.toMatchObject({ name: "CamdxError", httpStatus: 502 });
  });
});

describe("F3: one case per check", () => {
  it("answering 'not me' on both alerts for the same check reuses the case", async () => {
    const list: Alert[] = await (await alertsRoute.GET(get("/api/people/p-dara/alerts", await citizen("p-dara")), ctx({ personId: "p-dara" }))).json();
    expect(list).toHaveLength(2);
    const ids: string[] = [];
    for (const a of list) {
      const res = await respond.POST(post(`/api/alerts/${a.id}/respond`, { response: "not_me" }, await citizen("p-dara")), ctx({ alertId: a.id }));
      ids.push((await res.json()).caseId);
    }
    expect(ids[0]).toMatch(/^CT-/);
    expect(ids[1]).toBe(ids[0]);
    expect(await getStore().allDisputes()).toHaveLength(1);
  });
});

describe("F4: the session cookie works over plain http", () => {
  it("is not Secure over http, even in production", async () => {
    vi.stubEnv("NODE_ENV", "production");
    const res = await login.POST(post("/api/auth/login", { role: "citizen", personId: "p-dara" }));
    expect(res.headers.get("set-cookie")).not.toMatch(/Secure/);
  });

  it("is Secure over https", async () => {
    const req = new Request("https://camtrace.example/api/auth/login", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ role: "citizen", personId: "p-dara" }),
    });
    expect((await login.POST(req)).headers.get("set-cookie")).toMatch(/; Secure/);
  });
});
