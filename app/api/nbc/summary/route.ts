import { fixtureNbcSummary } from "@/lib/fixtures";

// V0 stub, no auth. V4 computes disputes by institution and requires an NBC session.
export async function GET(_req: Request) {
  return Response.json(fixtureNbcSummary);
}
