import { OFFLINE_PEOPLE, SANDBOX_PEOPLE, SEEDED_PEOPLE } from "@/lib/demo-people";
import { buildFootprint } from "@/lib/footprint";
import { usingCamdx } from "@/lib/source-select";
import { getStore } from "@/lib/store";
import type { NbcRow } from "@/lib/types";

/**
 * Regulator view: ID checks and "not me" cases per institution, across everyone CamTrace knows
 * (enrolled people + demo cast). Highest dispute rate first. One case per check (see disputes.ts).
 */
export async function nbcSummary(): Promise<NbcRow[]> {
  const store = getStore();
  const demo = [...(usingCamdx() ? SANDBOX_PEOPLE : OFFLINE_PEOPLE), ...SEEDED_PEOPLE].map((p) => p.personId);
  const people = [...new Set([...(await store.enrolled()), ...demo])];
  const footprints = await Promise.all(people.map((id) => buildFootprint(id, { enroll: false })));

  const checksBy = new Map<string, Set<string>>(); // institution -> check IDs
  for (const fp of footprints) {
    for (const c of fp?.checks ?? []) {
      if (!checksBy.has(c.requesterName)) checksBy.set(c.requesterName, new Set());
      checksBy.get(c.requesterName)!.add(`${c.person_id}:${c.id}`);
    }
  }

  const disputedChecks = new Set(
    (await store.allDisputes()).filter((d) => d.recordRef.type === "verification").map((d) => `${d.personId}:${d.recordRef.id}`),
  );

  const rows: NbcRow[] = [...checksBy.entries()].map(([institution, ids]) => {
    const checks = ids.size;
    const disputes = [...ids].filter((id) => disputedChecks.has(id)).length;
    return { institution, checks, disputes, disputeRate: checks ? Math.round((disputes / checks) * 100) / 100 : 0 };
  });
  return rows.sort((a, b) => b.disputeRate - a.disputeRate || b.disputes - a.disputes || b.checks - a.checks);
}
