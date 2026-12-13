import { expect, test } from "vitest";
import { OFFLINE_PEOPLE, SANDBOX_PEOPLE, SEEDED_PEOPLE } from "@/lib/demo-people";
import { quickPicks } from "@/lib/ui/bank-picks";

test("online cast picks the sandbox IDs and Srey", () => {
  expect(quickPicks([...SANDBOX_PEOPLE, ...SEEDED_PEOPLE]).map((p) => p.idNumber)).toEqual([
    "DOC-0001",
    "DOC-0002",
    "010000003",
  ]);
});

test("offline cast picks the seeded IDs", () => {
  expect(quickPicks([...OFFLINE_PEOPLE, ...SEEDED_PEOPLE]).map((p) => p.idNumber)).toEqual([
    "010000002",
    "010000001",
    "010000003",
  ]);
});

test("labels use the person's name; unknown people are skipped", () => {
  const picks = quickPicks([
    { personId: "PERSON-9999", name: "Nobody", nameKh: "", story: "" },
    { personId: "PERSON-0001", name: "MAO Socheata", nameKh: "", story: "" },
  ]);
  expect(picks).toEqual([{ label: "MAO Socheata", idNumber: "DOC-0001" }]);
});
