import { fixtureDemoPeople } from "@/lib/fixtures";

// V0 stub. V1 adds the sandbox people.
export async function GET(_req: Request) {
  return Response.json(fixtureDemoPeople);
}
