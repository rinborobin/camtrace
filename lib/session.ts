import { jwtVerify, SignJWT } from "jose";
import { ForbiddenError, UnauthorizedError } from "@/lib/http";
import { getDataSource } from "@/lib/source-select";
import type { HouseholdRelationship, Session } from "@/lib/types";

export const SESSION_COOKIE = "camtrace_session";
const MAX_AGE = 8 * 60 * 60; // 8 hours
const DEV_SECRET = "camtrace-dev-secret-change-me-in-production-0000";

function secret(): Uint8Array {
  const value = process.env.SESSION_SECRET;
  if (!value && process.env.NODE_ENV === "production") {
    console.warn("SESSION_SECRET is not set; using the development secret.");
  }
  return new TextEncoder().encode(value || DEV_SECRET);
}

function cookieAttributes(maxAge: number, secure: boolean): string {
  return `Path=/; HttpOnly; SameSite=Lax; Max-Age=${maxAge}${secure ? "; Secure" : ""}`;
}

/** Secure cookies only over https: over plain http (laptop demo, phone on the LAN) browsers would drop them. */
export function isHttps(req: Request): boolean {
  return new URL(req.url).protocol === "https:" || req.headers.get("x-forwarded-proto") === "https";
}

/** Set-Cookie header value carrying a signed session. */
export async function sessionCookie(session: Session, secure = false): Promise<string> {
  const token = await new SignJWT({ session })
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt()
    .setExpirationTime(`${MAX_AGE}s`)
    .sign(secret());
  return `${SESSION_COOKIE}=${token}; ${cookieAttributes(MAX_AGE, secure)}`;
}

export function clearSessionCookie(secure = false): string {
  return `${SESSION_COOKIE}=; ${cookieAttributes(0, secure)}`;
}

function readCookie(req: Request, name: string): string | null {
  const header = req.headers.get("cookie");
  if (!header) return null;
  for (const part of header.split(";")) {
    const [k, ...v] = part.trim().split("=");
    if (k === name) return v.join("=");
  }
  return null;
}

export async function getSession(req: Request): Promise<Session | null> {
  const token = readCookie(req, SESSION_COOKIE);
  if (!token) return null;
  try {
    const { payload } = await jwtVerify(token, secret(), { algorithms: ["HS256"] });
    const s = payload.session as Session | undefined;
    if (!s || typeof s !== "object" || !("role" in s)) return null;
    return s;
  } catch {
    return null;
  }
}

export async function requireSession(req: Request): Promise<Session> {
  const session = await getSession(req);
  if (!session) throw new UnauthorizedError();
  return session;
}

/** PARENT or GUARDIAN with approved authority may watch the related person (family mode). */
export function grantsAccess(rel: HouseholdRelationship): boolean {
  return (rel.type === "PARENT" || rel.type === "GUARDIAN") && (rel.authority_status === "VERIFIED" || rel.authority_status === "ACTIVE");
}

/** The session's citizen may see `personId`: themselves, or someone they have household authority over. */
export async function requireCitizenAccess(req: Request, personId: string): Promise<Session & { role: "citizen" }> {
  const session = await requireSession(req);
  if (session.role !== "citizen") throw new ForbiddenError("Citizens only");
  if (session.personId === personId) return session;
  const rels = await getDataSource(session.personId).getHouseholdRelationships(session.personId);
  if (rels.some((r) => r.related_person_id === personId && grantsAccess(r))) return session;
  throw new ForbiddenError("You can only see your own records or a family member you look after");
}
