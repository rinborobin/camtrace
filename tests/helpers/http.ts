import { sessionCookie } from "@/lib/session";
import type { Session } from "@/lib/types";

export const BASE = "http://localhost:3000";

/** Cookie header value for a session, as the browser would send it. */
export async function cookieFor(session: Session): Promise<string> {
  const setCookie = await sessionCookie(session);
  return setCookie.split(";")[0];
}

export async function citizen(personId: string): Promise<Record<string, string>> {
  return { cookie: await cookieFor({ role: "citizen", personId }) };
}

export function get(path: string, headers: Record<string, string> = {}): Request {
  return new Request(BASE + path, { headers });
}

export function post(path: string, body: unknown, headers: Record<string, string> = {}): Request {
  return new Request(BASE + path, {
    method: "POST",
    headers: { "content-type": "application/json", ...headers },
    body: JSON.stringify(body),
  });
}

export function ctx<T extends Record<string, string>>(params: T) {
  return { params: Promise.resolve(params) };
}
