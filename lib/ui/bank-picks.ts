import type { DemoPerson } from "@/lib/types";

/** National ID numbers of the demo cast (sandbox and seeded), for the bank's quick picks. */
const CAST_IDS: Record<string, string> = {
  "PERSON-0001": "DOC-0001",
  "PERSON-0002": "DOC-0002",
  "p-dara": "010000002",
  "p-sokha": "010000001",
  "p-srey": "010000003",
};

export function quickPicks(people: DemoPerson[]): { label: string; idNumber: string }[] {
  return people
    .filter((p) => p.personId in CAST_IDS)
    .map((p) => ({ label: p.name, idNumber: CAST_IDS[p.personId] }));
}
