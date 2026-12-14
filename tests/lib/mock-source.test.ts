import { beforeEach, describe, expect, it } from "vitest";
import { createSeed } from "@/lib/mock/seed";
import { MockSource } from "@/lib/mock/source";

const NOW = new Date("2026-12-13T09:00:00Z");
const DAY = 24 * 60 * 60 * 1000;
const daysBefore = (iso: string) => (NOW.getTime() - new Date(iso).getTime()) / DAY;

let src: MockSource;
beforeEach(() => {
  src = new MockSource(createSeed(NOW));
});

describe("MockSource", () => {
  it("finds people and returns null for unknown ones", async () => {
    expect((await src.getPerson("p-dara"))?.full_name).toBeTruthy();
    expect(await src.getPerson("nope")).toBeNull();
  });

  it("seeds Dara: lost ID, lost report 7 days ago, low-score Wallet X check", async () => {
    const [doc] = await src.getDocuments("p-dara");
    expect(doc.status).toBe("LOST");
    expect(doc.document_number).toBe("010000002");
    const [report] = await src.getLostReports("p-dara");
    expect(daysBefore(report.reported_at)).toBe(7);
    const [check] = await src.getVerifications("p-dara");
    expect(check.face_moi_score).toBe(0.42);
    expect(check.requester_id).toBe("org-wallet-x");
    expect(check.document_id).toBe(doc.id);
  });

  it("seeds Grandma Srey: a company 20 days old with no tax registration", async () => {
    const orgs = await src.getOrganizations("p-srey");
    expect(orgs).toHaveLength(1);
    expect(orgs[0].owner_id).toBe("p-srey");
    expect(daysBefore(orgs[0].company_registration_date!)).toBe(20);
    expect(await src.getTaxRegistrations(orgs[0].id)).toEqual([]);
  });

  it("seeds Sokha: 2 checks and 1 vehicle", async () => {
    expect(await src.getVerifications("p-sokha")).toHaveLength(2);
    expect(await src.getVehicles("p-sokha")).toHaveLength(1);
  });

  it("links Rithy to Srey as an active guardian", async () => {
    const [rel] = await src.getHouseholdRelationships("p-rithy");
    expect(rel).toMatchObject({ person_id: "p-rithy", related_person_id: "p-srey", type: "GUARDIAN", authority_status: "ACTIVE" });
  });

  it("resolves demo institutions by ID", async () => {
    expect((await src.getOrganization("org-wallet-x"))?.legal_name).toBe("Wallet X");
    expect(await src.getOrganization("org-nope")).toBeNull();
  });

  it("returns empty lists for an unknown person", async () => {
    for (const list of [
      await src.getDocuments("nope"),
      await src.getVerifications("nope"),
      await src.getLostReports("nope"),
      await src.getOrganizations("nope"),
      await src.getVehicles("nope"),
      await src.getCoverages("nope"),
      await src.getPaymentStatuses("nope"),
      await src.getApplications("nope"),
      await src.getHouseholdRelationships("nope"),
    ]) {
      expect(list).toEqual([]);
    }
  });
});
