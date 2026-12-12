import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { refreshAlerts } from "@/lib/alerts";
import { setClock } from "@/lib/clock";
import { routeDispute } from "@/lib/disputes";
import { resetMockSource } from "@/lib/source-select";
import { getStore } from "@/lib/store";

beforeEach(async () => {
  setClock(() => new Date("2026-12-13T09:00:00Z"));
  resetMockSource();
  await getStore().reset();
});
afterEach(() => setClock(null));

describe("refreshAlerts", () => {
  it("Dara gets her 2 high alerts once", async () => {
    const first = await refreshAlerts("p-dara");
    expect(first?.alerts.map((a) => a.rule).sort()).toEqual(["failed_face_match", "used_after_lost"]);
    expect(first?.created).toHaveLength(2);
    const second = await refreshAlerts("p-dara");
    expect(second?.alerts).toHaveLength(2);
    expect(second?.created).toEqual([]);
  });

  it("Srey gets new business + ghost company; Sokha gets nothing; unknown is null", async () => {
    expect((await refreshAlerts("p-srey"))?.alerts.map((a) => a.rule).sort()).toEqual(["ghost_company", "new_business"]);
    expect((await refreshAlerts("p-sokha"))?.alerts).toEqual([]);
    expect(await refreshAlerts("nope")).toBeNull();
  });
});

describe("routeDispute", () => {
  it("sends bank and e-wallet checks to MOI and NBC, government checks to MOI", () => {
    expect(routeDispute({ type: "verification", id: "x" }, "EWALLET")).toEqual(["MOI", "NBC"]);
    expect(routeDispute({ type: "verification", id: "x" }, "BANK")).toEqual(["MOI", "NBC"]);
    expect(routeDispute({ type: "verification", id: "x" }, "GOVERNMENT")).toEqual(["MOI"]);
  });

  it("sends each other record to the ministry that owns it", () => {
    expect(routeDispute({ type: "organization", id: "x" }, null)).toEqual(["MOC"]);
    expect(routeDispute({ type: "vehicle", id: "x" }, null)).toEqual(["MPWT"]);
    expect(routeDispute({ type: "application", id: "x" }, null)).toEqual(["MOI"]);
    expect(routeDispute({ type: "payment", id: "x" }, null)).toEqual(["MLVT"]);
  });
});
