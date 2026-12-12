import { fixtureHousehold } from "@/lib/fixtures";

// V0 stub: Rithy's household (Grandma Srey). V1 reads household relationships.
export async function GET(_req: Request, _ctx: RouteContext<"/api/people/[personId]/household">) {
  return Response.json(fixtureHousehold);
}
