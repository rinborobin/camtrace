import { UpstreamError } from "@/lib/http";
import type { DataSource } from "@/lib/source";
import type {
  Coverage,
  DocumentStatus,
  HouseholdRelationship,
  IdentityDocument,
  LostReport,
  Organization,
  PaymentStatus,
  Person,
  ServiceApplication,
  TaxRegistration,
  Vehicle,
  Verification,
} from "@/lib/types";

/** CamDX failed or isn't configured. `status` is CamDX's HTTP status (0 = network/config); callers get 502. */
export class CamdxError extends UpstreamError {
  constructor(
    public readonly status: number,
    message: string,
  ) {
    super(message);
  }
}

const PAGE = 100;
const CACHE_MS = 30_000;
const TIMEOUT_MS = 10_000;
const cache = new Map<string, { at: number; data: unknown }>();

export function clearCamdxCache(): void {
  cache.clear();
}

export function isCamdxConfigured(): boolean {
  return Boolean(process.env.CAMDX_BASE_URL && process.env.CAMDX_TOKEN);
}

function buildUrl(path: string, query: Record<string, string> = {}): string {
  const base = process.env.CAMDX_BASE_URL;
  if (!base || !process.env.CAMDX_TOKEN) throw new CamdxError(0, "CamDX is not configured");
  const url = new URL(path, base.endsWith("/") ? base : base + "/");
  for (const [k, v] of Object.entries(query)) url.searchParams.set(k, v);
  return url.toString();
}

/** GET a CamDX path. 404 → null. Never logs or returns the token. */
async function request(path: string, query?: Record<string, string>): Promise<unknown | null> {
  const url = buildUrl(path, query);
  const hit = cache.get(url);
  if (hit && Date.now() - hit.at < CACHE_MS) return hit.data;

  let res: Response;
  try {
    res = await fetch(url, {
      headers: { Authorization: `Bearer ${process.env.CAMDX_TOKEN}`, Accept: "application/json" },
      signal: AbortSignal.timeout(TIMEOUT_MS),
    });
  } catch {
    throw new CamdxError(0, `CamDX could not be reached (${path})`);
  }
  if (res.status === 404) return null;
  if (!res.ok) throw new CamdxError(res.status, `CamDX returned ${res.status} for ${path}`);
  let data: unknown;
  try {
    data = await res.json(); // can time out or be a non-JSON page (proxy, captive portal)
  } catch {
    throw new CamdxError(res.status, `CamDX sent an unreadable response for ${path}`);
  }
  cache.set(url, { at: Date.now(), data });
  return data;
}

export async function camdxGet<T>(path: string, query?: Record<string, string>): Promise<T | null> {
  return (await request(path, query)) as T | null;
}

export async function camdxList<T>(path: string, query: Record<string, string> = {}): Promise<T[]> {
  const items: T[] = [];
  for (let offset = 0; ; offset += PAGE) {
    const json = await request(path, { ...query, limit: String(PAGE), offset: String(offset) });
    if (json === null) return items;
    const page = extractItems<T>(json);
    items.push(...page);
    if (page.length < PAGE) return items;
  }
}

/** Accepts a bare array, `{ items }` or `{ data }`; anything else is an empty list. */
export function extractItems<T>(json: unknown): T[] {
  if (Array.isArray(json)) return json as T[];
  if (json && typeof json === "object") {
    const o = json as Record<string, unknown>;
    if (Array.isArray(o.items)) return o.items as T[];
    if (Array.isArray(o.data)) return o.data as T[];
  }
  return [];
}

// ---------------------------------------------------------------------------
// Sandbox → CamTrace types. Sandbox field names (checked 12 Dec 2026, API 0.4.0) are mapped here only.
// ---------------------------------------------------------------------------

type Raw = Record<string, unknown>;
const str = (v: unknown, fallback = ""): string => (typeof v === "string" ? v : v == null ? fallback : String(v));
const optStr = (v: unknown): string | undefined => (typeof v === "string" && v ? v : undefined);
const numOrNull = (v: unknown): number | null => {
  if (typeof v === "number") return v;
  if (typeof v === "string" && v.trim() !== "" && !Number.isNaN(Number(v))) return Number(v);
  return null;
};

const toPerson = (r: Raw): Person => ({
  id: str(r.id),
  full_name: str(r.full_name),
  full_name_kh: str(r.full_name_kh),
  dob: str(r.dob),
  identity_status: str(r.identity_status),
});

const toDocument = (r: Raw): IdentityDocument => ({
  id: str(r.id),
  person_id: str(r.person_id),
  document_type: str(r.document_type),
  document_number: str(r.document_ref ?? r.document_number),
  status: str(r.status) as DocumentStatus,
});

const toVerification = (r: Raw): Verification => ({
  id: str(r.id),
  person_id: str(r.person_id),
  requester_id: str(r.requester_id),
  check_type: str(r.check_type),
  checked_at: str(r.checked_at),
  score: numOrNull(r.score),
  face_moi_score: numOrNull(r.face_moi_score),
  liveness_score: numOrNull(r.liveness_score),
  incorrect_fields: Array.isArray(r.incorrect_fields) ? r.incorrect_fields.map((f) => str(f)) : [],
  document_id: optStr(r.identity_document_id ?? r.document_id),
});

const toLostReport = (r: Raw): LostReport => ({
  id: str(r.id),
  person_id: str(r.person_id),
  document_id: str(r.document_id),
  reported_at: str(r.reported_at),
  status: str(r.status),
});

const toOrganization = (r: Raw): Organization => ({
  id: str(r.id),
  legal_name: str(r.legal_name),
  kind: str(r.kind),
  status: str(r.status),
  company_registration_date: optStr(r.company_registration_date),
  owner_id: optStr(r.owner_id),
});

const toTax = (r: Raw): TaxRegistration => ({
  id: str(r.id),
  organization_id: str(r.organization_id),
  tin: str(r.tin),
  status: str(r.status),
});

const toVehicle = (r: Raw): Vehicle => ({
  id: str(r.id),
  person_id: str(r.owner_id ?? r.person_id),
  plate_number: str(r.plate_number),
  status: str(r.status) as Vehicle["status"],
});

const toCoverage = (r: Raw): Coverage => ({
  id: str(r.id),
  person_id: str(r.person_id),
  programme_code: str(r.programme_code),
  status: str(r.status),
  valid_until: str(r.valid_until),
  employer_id: optStr(r.employer_id),
});

const toPayment = (r: Raw): PaymentStatus => ({
  id: str(r.id),
  person_id: str(r.person_id),
  status: str(r.status) as PaymentStatus["status"],
  amount: numOrNull(r.amount) ?? 0,
  currency: optStr(r.currency),
});

const toApplication = (r: Raw): ServiceApplication => ({
  id: str(r.id),
  person_id: str(r.applicant_id ?? r.person_id),
  service_id: str(r.service_id),
  submitted_at: str(r.submitted_at),
  status: str(r.status),
});

const MOI = "/moi/open-api/v1";
const person = (id: string) => `${MOI}/people/${encodeURIComponent(id)}`;

/** Live citizen records from the CamDX sandbox, one ministry endpoint per section. */
export class CamdxSource implements DataSource {
  async getPerson(id: string) {
    const r = await camdxGet<Raw>(person(id));
    return r ? toPerson(r) : null;
  }
  async getDocuments(personId: string) {
    return (await camdxList<Raw>(`${person(personId)}/identity-documents`)).map(toDocument);
  }
  async getVerifications(personId: string) {
    return (await camdxList<Raw>(`${person(personId)}/identity-verifications`)).map(toVerification);
  }
  async getLostReports(personId: string) {
    return (await camdxList<Raw>(`${person(personId)}/lost-reports`)).map(toLostReport);
  }
  async getOrganizations(personId: string) {
    return (await camdxList<Raw>("/moc/open-api/v1/organizations", { owner_id: personId })).map(toOrganization);
  }
  async getTaxRegistrations(organizationId: string) {
    return (await camdxList<Raw>("/mef/open-api/v1/tax-registrations", { organization_id: organizationId })).map(toTax);
  }
  async getVehicles(personId: string) {
    return (await camdxList<Raw>("/mpwt/open-api/v1/vehicles", { owner_id: personId })).map(toVehicle);
  }
  async getCoverages(personId: string) {
    return (await camdxList<Raw>("/mlvt/open-api/v1/coverages", { person_id: personId, programme_code: "NSSF" })).map(
      toCoverage,
    );
  }
  async getPaymentStatuses(personId: string) {
    return (await camdxList<Raw>("/mlvt/open-api/v1/payment-statuses", { person_id: personId })).map(toPayment);
  }
  async getApplications(personId: string) {
    return (await camdxList<Raw>(`${person(personId)}/service-applications`)).map(toApplication);
  }
  async getHouseholdRelationships(personId: string): Promise<HouseholdRelationship[]> {
    const households = await camdxList<Raw>(`${person(personId)}/households`);
    return households
      .flatMap((h) => (Array.isArray(h.relationships) ? (h.relationships as Raw[]) : []))
      .filter((r) => r.person_id === personId)
      .map((r) => ({
        person_id: str(r.person_id),
        related_person_id: str(r.related_person_id),
        type: str(r.relationship ?? r.type),
        authority_status: str(r.authority_status),
      }));
  }
  async getOrganization(id: string) {
    const r = await camdxGet<Raw>(`/moc/open-api/v1/organizations/${encodeURIComponent(id)}`);
    return r ? toOrganization(r) : null;
  }
}
