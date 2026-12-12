import { ForbiddenError, withErrors } from "@/lib/http";
import { grantsAccess, requireSession } from "@/lib/session";
import { getDataSource } from "@/lib/source-select";
import type { HouseholdMember, HouseholdRelationship } from "@/lib/types";

/** People this citizen may watch in family mode. */
export async function GET(req: Request, ctx: RouteContext<"/api/people/[personId]/household">) {
  return withErrors(async () => {
    const { personId } = await ctx.params;
    const session = await requireSession(req);
    if (session.role !== "citizen" || session.personId !== personId) throw new ForbiddenError("Only your own household");
    // One entry per person; GUARDIAN wins over PARENT when both exist.
    const byPerson = new Map<string, HouseholdRelationship>();
    for (const r of (await getDataSource(personId).getHouseholdRelationships(personId)).filter(grantsAccess)) {
      const seen = byPerson.get(r.related_person_id);
      if (!seen || (r.type === "GUARDIAN" && seen.type !== "GUARDIAN")) byPerson.set(r.related_person_id, r);
    }
    const rels = [...byPerson.values()];
    const members: HouseholdMember[] = await Promise.all(
      rels.map(async (r) => {
        const person = await getDataSource(r.related_person_id).getPerson(r.related_person_id);
        return {
          personId: r.related_person_id,
          name: person?.full_name || r.related_person_id,
          type: r.type,
          authorityStatus: r.authority_status,
        };
      }),
    );
    return Response.json(members);
  });
}
