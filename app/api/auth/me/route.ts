import { fixtureSession } from "@/lib/fixtures";

// V0 stub: always Dara. V1 reads the session cookie (401 if none).
export async function GET(_req: Request) {
  return Response.json(fixtureSession);
}
