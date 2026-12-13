import { expect, test } from "vitest";
import type { Alert, Footprint } from "@/lib/types";
import { deriveSignal } from "@/lib/ui/signal";

function footprint(over: Partial<Footprint> = {}): Footprint {
  return {
    person: { id: "p", full_name: "A", full_name_kh: "ក", dob: "1990-01-01", identity_status: "ACTIVE" },
    documents: [{ id: "d1", person_id: "p", document_type: "NATIONAL_ID", document_number: "DOC-1", status: "VALID" }],
    lostReports: [],
    ...over,
  } as Footprint;
}

function alert(response: Alert["response"]): Alert {
  return {
    id: "a1", personId: "p", key: "k", createdAt: "2026-12-13T00:00:00Z", response, caseId: response === "not_me" ? "CASE-1" : null,
    rule: "used_after_lost", level: "high", title: "t", detail: "d", recordRef: { type: "verification", id: "v1" },
  } as Alert;
}

test("clean footprint is CLEAR", () => {
  expect(deriveSignal(footprint(), [])).toBe("CLEAR");
});
test("a lost report makes it LOST", () => {
  const lostReports = [{ id: "l", person_id: "p", document_id: "d1", reported_at: "2026-12-02", status: "OPEN" }];
  expect(deriveSignal(footprint({ lostReports }), [])).toBe("LOST");
});
test("a LOST document makes it LOST", () => {
  const documents = [{ id: "d1", person_id: "p", document_type: "NATIONAL_ID", document_number: "DOC-1", status: "LOST" as const }];
  expect(deriveSignal(footprint({ documents }), [])).toBe("LOST");
});
test("a not-me alert makes it DISPUTED, even when lost", () => {
  const documents = [{ id: "d1", person_id: "p", document_type: "NATIONAL_ID", document_number: "DOC-1", status: "LOST" as const }];
  expect(deriveSignal(footprint({ documents }), [alert("not_me")])).toBe("DISPUTED");
});
test("an alert answered 'me' or unanswered doesn't dispute", () => {
  expect(deriveSignal(footprint(), [alert("me"), alert(null)])).toBe("CLEAR");
});
