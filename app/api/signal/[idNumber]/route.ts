import { fixtureSignal } from "@/lib/fixtures";

// V0 stub: always DISPUTED, no auth. V3 needs a bank session or x-api-key and computes the real status.
export async function GET(_req: Request, _ctx: RouteContext<"/api/signal/[idNumber]">) {
  return Response.json(fixtureSignal);
}
