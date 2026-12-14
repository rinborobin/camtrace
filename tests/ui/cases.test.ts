import { expect, test } from "vitest";
import type { Alert } from "@/lib/types";
import { casesFromAlerts } from "@/lib/ui/cases";

function alert(id: string, createdAt: string, caseId: string | null): Alert {
  return {
    id, personId: "p", key: id, createdAt, caseId, response: caseId ? "not_me" : null,
    rule: "used_after_lost", level: "high", title: id, detail: "", recordRef: { type: "verification", id: "v" },
  } as Alert;
}

test("alerts without a case are dropped", () => {
  expect(casesFromAlerts([alert("a", "2026-12-13T01:00:00Z", null)])).toEqual([]);
});

test("two alerts sharing a case give one entry", () => {
  const a = alert("a", "2026-12-13T01:00:00Z", "CASE-1");
  const b = alert("b", "2026-12-13T01:00:01Z", "CASE-1");
  const out = casesFromAlerts([a, b]);
  expect(out.map((c) => c.caseId)).toEqual(["CASE-1"]);
});

test("newest case first", () => {
  const older = alert("a", "2026-12-12T01:00:00Z", "CASE-OLD");
  const newer = alert("b", "2026-12-13T01:00:00Z", "CASE-NEW");
  expect(casesFromAlerts([older, newer]).map((c) => c.caseId)).toEqual(["CASE-NEW", "CASE-OLD"]);
});
