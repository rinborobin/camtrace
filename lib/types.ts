/**
 * Shared types for the CamTrace backend and frontend.
 * The API contract (docs/api.md) is built from these. Fields may be added, never removed or renamed.
 */

export type ISO = string;

// ---------------------------------------------------------------------------
// CamDX records (CamTrace.md §7.1). Fields marked `?` are guesses until checked against the sandbox.
// ---------------------------------------------------------------------------

export type Person = {
  id: string;
  full_name: string;
  full_name_kh: string;
  dob: string;
  identity_status: string;
};

export type DocumentStatus = "VALID" | "LOST" | "REVOKED" | "EXPIRED";

export type IdentityDocument = {
  id: string;
  person_id: string;
  document_type: string;
  document_number: string;
  status: DocumentStatus;
};

export type Verification = {
  id: string;
  person_id: string;
  requester_id: string;
  check_type: string;
  checked_at: ISO;
  score: number | null;
  face_moi_score: number | null;
  liveness_score: number | null;
  incorrect_fields: string[];
  document_id?: string;
};

export type LostReport = {
  id: string;
  person_id: string;
  document_id: string;
  reported_at: ISO;
  status: string;
};

export type Organization = {
  id: string;
  legal_name: string;
  kind: string;
  status: string;
  company_registration_date?: string;
  owner_id?: string;
};

export type TaxRegistration = {
  id: string;
  organization_id: string;
  tin: string;
  status: string;
};

export type Vehicle = {
  id: string;
  person_id: string;
  plate_number: string;
  status: "REGISTERED" | "SUSPENDED" | "TRANSFER_PENDING";
};

export type Coverage = {
  id: string;
  person_id: string;
  programme_code: string;
  status: string;
  valid_until: string;
  employer_id?: string;
};

export type PaymentStatus = {
  id: string;
  person_id: string;
  status: "PAID" | "PENDING" | "FAILED";
  amount: number;
  currency?: string;
};

export type ServiceApplication = {
  id: string;
  person_id: string;
  service_id: string;
  submitted_at: ISO;
  status: string;
};

export type HouseholdRelationship = {
  person_id: string;
  related_person_id: string;
  type: string;
  authority_status: string;
};

// ---------------------------------------------------------------------------
// CamTrace API types
// ---------------------------------------------------------------------------

export type Session =
  | { role: "citizen"; personId: string }
  | { role: "bank"; institution: string }
  | { role: "nbc" };

export type LoginRequest =
  | { role: "citizen"; personId: string }
  | { role: "bank" }
  | { role: "nbc" };

export type DemoPerson = {
  personId: string;
  name: string;
  nameKh: string;
  story: string;
};

export type CheckItem = Verification & {
  requesterName: string;
  requesterKind: string | null;
  simulated: boolean;
};

export type BusinessItem = Organization & { tax: TaxRegistration | null };

export type Footprint = {
  person: Person;
  documents: IdentityDocument[];
  checks: CheckItem[];
  lostReports: LostReport[];
  businesses: BusinessItem[];
  vehicles: Vehicle[];
  employment: Coverage[];
  payments: PaymentStatus[];
  applications: ServiceApplication[];
};

export type RuleId =
  | "used_after_lost"
  | "failed_face_match"
  | "new_business"
  | "ghost_company"
  | "mule_pattern"
  | "vehicle_transfer"
  | "unknown_application"
  | "nssf_failed";

export type Level = "high" | "medium" | "confirm" | "info";

export type RecordRef = {
  type: "verification" | "organization" | "vehicle" | "application" | "payment";
  id: string;
};

export type RuleHit = {
  rule: RuleId;
  level: Level;
  title: string;
  detail: string;
  recordRef: RecordRef;
};

export type AlertResponse = "me" | "not_me";

export type Alert = RuleHit & {
  id: string;
  personId: string;
  key: string;
  createdAt: ISO;
  response: AlertResponse | null;
  caseId: string | null;
};

export type RespondRequest = { response: AlertResponse; reason?: string };
export type RespondResult = { caseId: string | null };

export type Institution = "MOI" | "MOC" | "MPWT" | "MLVT" | "NBC";
export type DisputeStatus = "ROUTED" | "UNDER_REVIEW" | "RESOLVED";

export type Dispute = {
  caseId: string;
  personId: string;
  alertId: string;
  recordRef: RecordRef;
  requesterName: string | null;
  reason: string | null;
  routedTo: Institution[];
  status: DisputeStatus;
  createdAt: ISO;
  history: { at: ISO; status: DisputeStatus | "RECEIVED"; note: string }[];
};

export type SignalStatus = "CLEAR" | "DISPUTED" | "LOST";
export type Signal = { status: SignalStatus; since?: ISO };

export type HouseholdMember = {
  personId: string;
  name: string;
  type: string;
  authorityStatus: string;
};

export type SimulateCheckRequest = { personId: string; requesterId: string; faceScore: number };
export type SimulateCheckResult = { check: CheckItem; newAlerts: Alert[] };

export type NbcRow = {
  institution: string;
  checks: number;
  disputes: number;
  disputeRate: number;
};

export type ApiError = { error: string };
