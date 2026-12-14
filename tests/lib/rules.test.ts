import { describe, expect, it } from "vitest";
import { runRules } from "@/lib/rules";
import type { BusinessItem, CheckItem, Footprint, IdentityDocument, LostReport } from "@/lib/types";

const NOW = new Date("2026-12-13T09:00:00Z");
const daysAgo = (n: number) => new Date(NOW.getTime() - n * 864e5).toISOString();

function fp(parts: Partial<Footprint> = {}): Footprint {
  return {
    person: { id: "p-x", full_name: "X", full_name_kh: "", dob: "", identity_status: "VERIFIED" },
    documents: [],
    checks: [],
    lostReports: [],
    businesses: [],
    vehicles: [],
    employment: [],
    payments: [],
    applications: [],
    ...parts,
  };
}

const lostDoc: IdentityDocument = { id: "d1", person_id: "p-x", document_type: "NATIONAL_ID", document_number: "010000002", status: "LOST" };
const report = (days: number): LostReport => ({ id: "lr1", person_id: "p-x", document_id: "d1", reported_at: daysAgo(days), status: "REPORTED" });

function check(over: Partial<CheckItem> = {}): CheckItem {
  return {
    id: "v-dara-1",
    person_id: "p-x",
    requester_id: "org-wallet-x",
    check_type: "INFO_FACE_IDCARD",
    checked_at: daysAgo(1),
    score: 0.95,
    face_moi_score: 0.95,
    liveness_score: null,
    incorrect_fields: [],
    document_id: "d1",
    requesterName: "Wallet X",
    requesterKind: "EWALLET",
    simulated: false,
    ...over,
  };
}

function business(over: Partial<BusinessItem> = {}): BusinessItem {
  return {
    id: "org-1",
    legal_name: "Golden Lotus Trading Co.",
    kind: "BUSINESS",
    status: "ACTIVE",
    company_registration_date: daysAgo(20),
    owner_id: "p-x",
    tax: null,
    ...over,
  };
}

const rules = (f: Footprint) => runRules(f, NOW).map((h) => h.rule).sort();

describe("used_after_lost + failed_face_match", () => {
  it("Dara: a low-score check after the lost report fires both, high", () => {
    const hits = runRules(
      fp({ documents: [lostDoc], lostReports: [report(7)], checks: [check({ face_moi_score: 0.42, liveness_score: 0.55, score: 0.42 })] }),
      NOW,
    );
    expect(hits.map((h) => h.rule).sort()).toEqual(["failed_face_match", "used_after_lost"]);
    for (const h of hits) {
      expect(h.level).toBe("high");
      expect(h.recordRef).toEqual({ type: "verification", id: "v-dara-1" });
    }
    const lost = hits.find((h) => h.rule === "used_after_lost")!;
    expect(lost.title).toBe("Wallet X checked your reported-lost ID");
    expect(lost.detail).toBe("Checked on 12 Dec 2026, after you reported this ID lost on 6 Dec 2026.");
    const face = hits.find((h) => h.rule === "failed_face_match")!;
    expect(face.title).toBe("Wallet X checked your ID, face match low");
    expect(face.detail).toBe("Checked on 12 Dec 2026. Face match 0.42, liveness 0.55.");
  });

  it("no used_after_lost when the check came before the report", () => {
    expect(rules(fp({ documents: [lostDoc], lostReports: [report(7)], checks: [check({ checked_at: daysAgo(8) })] }))).toEqual([]);
  });

  it("no used_after_lost once the document is valid again", () => {
    expect(rules(fp({ documents: [{ ...lostDoc, status: "VALID" }], lostReports: [report(7)], checks: [check()] }))).toEqual([]);
  });

  it("no used_after_lost when the check used a different document", () => {
    const passport: IdentityDocument = { ...lostDoc, id: "d2", document_type: "PASSPORT", status: "VALID" };
    expect(rules(fp({ documents: [lostDoc, passport], lostReports: [report(7)], checks: [check({ document_id: "d2" })] }))).toEqual([]);
  });

  it("null scores with no incorrect fields never count as a failed face match", () => {
    expect(rules(fp({ checks: [check({ score: null, face_moi_score: null, liveness_score: null })] }))).toEqual([]);
  });

  it("incorrect fields fire failed_face_match with a 'details didn't match' title", () => {
    const [hit] = runRules(fp({ checks: [check({ face_moi_score: null, incorrect_fields: ["dob"], requesterName: "MOI" })] }), NOW);
    expect(hit.rule).toBe("failed_face_match");
    expect(hit.title).toBe("MOI checked your ID, details didn't match");
    expect(hit.detail).toBe("Checked on 12 Dec 2026. These details didn't match: date of birth.");
  });

  it("a score of exactly 0.6 is not low", () => {
    expect(rules(fp({ checks: [check({ face_moi_score: 0.6, liveness_score: 0.6 })] }))).toEqual([]);
  });
});

describe("new_business + ghost_company", () => {
  it("Srey: a 20-day-old untaxed company fires both", () => {
    const hits = runRules(fp({ businesses: [business()] }), NOW);
    expect(hits.map((h) => h.rule).sort()).toEqual(["ghost_company", "new_business"]);
    const nb = hits.find((h) => h.rule === "new_business")!;
    expect(nb).toMatchObject({ level: "confirm", title: "You are listed as owner of Golden Lotus Trading Co.", recordRef: { type: "organization", id: "org-1" } });
    const gc = hits.find((h) => h.rule === "ghost_company")!;
    expect(gc).toMatchObject({ level: "medium", title: "Golden Lotus Trading Co. has no tax registration" });
  });

  it("a 31-day-old company is not new", () => {
    expect(rules(fp({ businesses: [business({ company_registration_date: daysAgo(31) })] }))).toEqual(["ghost_company"]);
  });

  it("an active tax registration means no ghost company", () => {
    const tax = { id: "t1", organization_id: "org-1", tin: "TIN-1", status: "ACTIVE" };
    expect(rules(fp({ businesses: [business({ company_registration_date: "2013-03-25", tax })] }))).toEqual([]);
  });

  it("an inactive tax registration still counts as a ghost company", () => {
    const tax = { id: "t1", organization_id: "org-1", tin: "TIN-1", status: "SUSPENDED" };
    expect(rules(fp({ businesses: [business({ company_registration_date: "2013-03-25", tax })] }))).toEqual(["ghost_company"]);
  });
});

it("Sokha: a clean footprint has no alerts", () => {
  expect(runRules(fp({ documents: [{ ...lostDoc, status: "VALID" }], checks: [check(), check({ id: "v2", checked_at: daysAgo(40) })] }), NOW)).toEqual([]);
});
