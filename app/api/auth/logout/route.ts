import { clearSessionCookie, isHttps } from "@/lib/session";

export async function POST(req: Request) {
  return Response.json({ ok: true }, { headers: { "set-cookie": clearSessionCookie(isHttps(req)) } });
}
