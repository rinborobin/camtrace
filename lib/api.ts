import type {
  Alert,
  ApiError,
  DemoPerson,
  Dispute,
  Footprint,
  HouseholdMember,
  LoginRequest,
  NbcRow,
  RespondRequest,
  RespondResult,
  Session,
  Signal,
  SimulateCheckRequest,
  SimulateCheckResult,
} from "@/lib/types";

const ACTIVE_PERSON_KEY = "camtrace_active_person";

export const SIMULATOR_INSTITUTIONS = [
  { id: "org-wallet-x", name: "Wallet X", kind: "EWALLET" },
  { id: "org-angkor-bank", name: "Angkor Demo Bank", kind: "BANK" },
] as const;

export function getLastActivePersonId(): string {
  if (typeof window === "undefined") return "p-dara";
  try {
    return window.localStorage.getItem(ACTIVE_PERSON_KEY) || "p-dara";
  } catch {
    return "p-dara";
  }
}

export function setLastActivePersonId(personId: string): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(ACTIVE_PERSON_KEY, personId);
  } catch {
    // Ignore storage access errors
  }
}

/** Thrown by every API call on a non-2xx response; still an Error with the server's message. */
export class ApiRequestError extends Error {
  status: number;
  constructor(message: string, status: number) {
    super(message);
    this.name = "ApiRequestError";
    this.status = status;
  }
}

async function requestJson<T>(url: string, init?: RequestInit): Promise<T> {
  const res = await fetch(url, {
    cache: "no-store",
    ...init,
    headers: {
      ...(init?.body ? { "Content-Type": "application/json" } : {}),
      ...(init?.headers ?? {}),
    },
  });

  const data = (await res.json().catch(() => ({}))) as T & Partial<ApiError>;
  if (!res.ok) {
    throw new ApiRequestError(data.error || `Request failed (${res.status})`, res.status);
  }
  return data;
}

export async function loginSession(payload: LoginRequest): Promise<Session> {
  const session = await requestJson<Session>("/api/auth/login", {
    method: "POST",
    body: JSON.stringify(payload),
  });
  if (payload.role === "citizen") {
    setLastActivePersonId(payload.personId);
  }
  return session;
}

export async function logoutSession(): Promise<void> {
  await requestJson<{ ok: true }>("/api/auth/logout", { method: "POST" });
}

export async function fetchSession(): Promise<Session | null> {
  const res = await fetch("/api/auth/me", { cache: "no-store" });
  if (res.status === 401) return null;
  if (!res.ok) throw new Error(`Auth check failed (${res.status})`);
  return (await res.json()) as Session;
}

export async function fetchDemoPeople(): Promise<DemoPerson[]> {
  return requestJson<DemoPerson[]>("/api/demo-people");
}

export async function fetchFootprint(personId: string): Promise<Footprint> {
  return requestJson<Footprint>(`/api/footprint/${encodeURIComponent(personId)}`);
}

export async function fetchAlerts(personId: string): Promise<Alert[]> {
  return requestJson<Alert[]>(`/api/people/${encodeURIComponent(personId)}/alerts`);
}

export async function fetchAlertById(personId: string, alertId: string): Promise<Alert | null> {
  const list = await fetchAlerts(personId);
  return list.find((a) => a.id === alertId) ?? null;
}

export async function fetchHousehold(personId: string): Promise<HouseholdMember[]> {
  try {
    return await requestJson<HouseholdMember[]>(
      `/api/people/${encodeURIComponent(personId)}/household`
    );
  } catch {
    return [];
  }
}

export async function respondToAlert(
  alertId: string,
  payload: RespondRequest
): Promise<RespondResult> {
  return requestJson<RespondResult>(`/api/alerts/${encodeURIComponent(alertId)}/respond`, {
    method: "POST",
    body: JSON.stringify(payload),
  });
}

export async function fetchDisputeCase(caseId: string): Promise<Dispute> {
  return requestJson<Dispute>(`/api/disputes/${encodeURIComponent(caseId)}`);
}

export async function fetchBankSignal(idNumber: string): Promise<Signal> {
  return requestJson<Signal>(`/api/signal/${encodeURIComponent(idNumber.trim())}`);
}

export async function simulateBankCheck(
  payload: SimulateCheckRequest
): Promise<SimulateCheckResult> {
  return requestJson<SimulateCheckResult>("/api/simulate/check", {
    method: "POST",
    body: JSON.stringify(payload),
  });
}

export async function resetDemoData(): Promise<void> {
  await requestJson<{ ok: true }>("/api/simulate/reset", { method: "POST" });
}

export async function fetchNbcSummary(): Promise<NbcRow[]> {
  return requestJson<NbcRow[]>("/api/nbc/summary");
}
