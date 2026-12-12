import type { LoginRequest } from "@/lib/types";

export type AppKind = "citizen" | "bank" | "nbc";
export type SavedCitizen = { signedInPersonId: string; path: string };

const KEY = "camtrace.citizen";
const CITIZEN_PATH = /^\/(dashboard|alerts|family|cases|disputes)\/[^/?#]+(\/[^/?#]+)?$/;

export function appForPath(pathname: string): AppKind {
  if (pathname === "/bank" || pathname.startsWith("/bank/")) return "bank";
  if (pathname === "/nbc" || pathname.startsWith("/nbc/")) return "nbc";
  return "citizen";
}

function browserStorage(): Storage | null {
  try {
    return typeof window === "undefined" ? null : window.localStorage;
  } catch {
    return null;
  }
}

export function saveCitizen(saved: SavedCitizen, storage: Storage | null = browserStorage()): void {
  try {
    storage?.setItem(KEY, JSON.stringify(saved));
  } catch {
    // Storage full or blocked: switching back will land on sign-in instead.
  }
}

export function loadCitizen(storage: Storage | null = browserStorage()): SavedCitizen | null {
  try {
    const raw = storage?.getItem(KEY);
    if (!raw) return null;
    const parsed: unknown = JSON.parse(raw);
    if (!parsed || typeof parsed !== "object") return null;
    const { signedInPersonId, path } = parsed as Record<string, unknown>;
    if (typeof signedInPersonId !== "string" || !signedInPersonId) return null;
    const safePath =
      typeof path === "string" && CITIZEN_PATH.test(path)
        ? path
        : `/dashboard/${encodeURIComponent(signedInPersonId)}`;
    return { signedInPersonId, path: safePath };
  } catch {
    return null;
  }
}

export function planSwitch(
  target: AppKind,
  saved: SavedCitizen | null,
): { login: LoginRequest | null; href: string } {
  if (target === "bank") return { login: { role: "bank" }, href: "/bank" };
  if (target === "nbc") return { login: { role: "nbc" }, href: "/nbc" };
  if (!saved) return { login: null, href: "/" };
  return { login: { role: "citizen", personId: saved.signedInPersonId }, href: saved.path };
}

/** Dispatched on window by the demo panel after Simulate and Reset; data screens reload on it. */
export const DEMO_REFRESH_EVENT = "camtrace:refresh";

/** The person whose data a citizen route shows, if any (e.g. /alerts/PERSON-0001 → PERSON-0001). */
export function personIdFromPath(pathname: string): string | null {
  const m = /^\/(dashboard|alerts|family|cases)\/([^/?#]+)/.exec(pathname);
  return m ? decodeURIComponent(m[2]) : null;
}
