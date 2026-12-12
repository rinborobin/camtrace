import { fixtureAlerts } from "@/lib/fixtures";

// V0 stub: Dara's 2 alerts. V2 runs the risk rules and reads alerts from SQLite.
export async function GET(_req: Request, _ctx: RouteContext<"/api/people/[personId]/alerts">) {
  return Response.json(fixtureAlerts);
}
