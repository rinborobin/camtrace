import { fixtureFootprint } from "@/lib/fixtures";

// V0 stub: always Dara's footprint. V1 fetches live from CamDX (or mock data for p-* people).
export async function GET(_req: Request, _ctx: RouteContext<"/api/footprint/[personId]">) {
  return Response.json(fixtureFootprint);
}
