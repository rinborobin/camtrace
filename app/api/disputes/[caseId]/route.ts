import { fixtureDispute } from "@/lib/fixtures";

// V0 stub: one sample case. V2 reads disputes from SQLite.
export async function GET(_req: Request, _ctx: RouteContext<"/api/disputes/[caseId]">) {
  return Response.json(fixtureDispute);
}
