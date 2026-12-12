import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { setClock } from "@/lib/clock";
import { buildFootprint } from "@/lib/footprint";
import { resetMockSource } from "@/lib/source-select";
import { getStore } from "@/lib/store";

beforeEach(async () => {
  setClock(() => new Date("2026-12-13T09:00:00Z"));
  resetMockSource();
  await getStore().reset();
});
afterEach(() => setClock(null));

describe("buildFootprint", () => {
  it("joins every section and names who checked the ID", async () => {
    const fp = await buildFootprint("p-dara");
    expect(fp?.person.id).toBe("p-dara");
    expect(fp?.documents[0].status).toBe("LOST");
    expect(fp?.checks[0]).toMatchObject({ requesterName: "Wallet X", requesterKind: "EWALLET", simulated: false });
  });

  it("marks businesses with no tax registration", async () => {
    const fp = await buildFootprint("p-srey");
    expect(fp?.businesses[0].tax).toBeNull();
  });

  it("returns null for an unknown person", async () => {
    expect(await buildFootprint("nope")).toBeNull();
  });

  it("puts simulated checks first, flagged as simulated", async () => {
    await getStore().addSimulatedCheck({
      id: "sim-1",
      person_id: "p-sokha",
      requester_id: "org-wallet-x",
      check_type: "INFO_FACE_IDCARD",
      checked_at: "2026-12-13T08:59:00.000Z",
      score: 0.4,
      face_moi_score: 0.4,
      liveness_score: 0.4,
      incorrect_fields: [],
      document_id: "d-sokha-1",
    });
    const fp = await buildFootprint("p-sokha");
    expect(fp?.checks).toHaveLength(3);
    expect(fp?.checks[0]).toMatchObject({ id: "sim-1", simulated: true, requesterName: "Wallet X" });
  });

  it("enrolls the person", async () => {
    await buildFootprint("p-dara");
    expect(await getStore().enrolled()).toContain("p-dara");
  });
});
