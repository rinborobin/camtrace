import { withErrors } from "@/lib/http";
import { requireSession } from "@/lib/session";

export async function GET(req: Request) {
  return withErrors(async () => Response.json(await requireSession(req)));
}
