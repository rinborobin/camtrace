import { clearCamdxCache } from "@/lib/camdx";
import { ForbiddenError, withErrors } from "@/lib/http";
import { resetMockSource } from "@/lib/source-select";
import { getStore } from "@/lib/store";

/** Demo only: wipe alerts, cases, simulated checks and enrollments, and re-seed mock data. */
export async function POST(_req: Request) {
  return withErrors(async () => {
    if (process.env.ALLOW_DEMO_RESET !== "true") throw new ForbiddenError("Demo reset is disabled (set ALLOW_DEMO_RESET=true)");
    await getStore().reset();
    resetMockSource();
    clearCamdxCache();
    return Response.json({ ok: true });
  });
}
