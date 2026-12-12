import { clearSessionCookie } from "@/lib/session";

export async function POST(_req: Request) {
  return Response.json({ ok: true }, { headers: { "set-cookie": clearSessionCookie() } });
}
