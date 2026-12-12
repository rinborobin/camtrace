export type Language = "en" | "km";

export type DocumentStatus = "VALID" | "LOST" | "REVOKED" | "EXPIRED";
export type DocumentType = "NATIONAL_ID" | "PASSPORT" | "FAMILY_BOOK";

export type SignalStatus = "CLEAR" | "DISPUTED" | "LOST";

export type AlertLevel = "HIGH" | "MEDIUM" | "CONFIRM" | "INFO";

export type AlertRule =
  | "USED_AFTER_LOST"
  | "FAILED_FACE_MATCH"
  | "MULE_PATTERN"
  | "NEW_BUSINESS"
  | "GHOST_COMPANY"
  | "VEHICLE_TRANSFER"
  | "UNKNOWN_APPLICATION"
  | "NSSF_UNPAID";

export type AlertResponseType = "me" | "not_me" | null;

export type MinistryCode = "MOI" | "MOC" | "MPWT" | "MLVT" | "MEF" | "NBC" | "MOEYS" | "MOSVY";

export interface PersonProfile {
  id: string;
  full_name: string;
  full_name_kh: string;
  dob: string;
  identity_status: "ACTIVE" | "LOST_REPORTED" | "DISPUTED";
  id_number: string;
  phone_masked: string;
  persona_tag: string;
  persona_tag_kh: string;
  persona_summary: string;
  persona_summary_kh: string;
  avatar_initials: string;
  signal_status: SignalStatus;
  lost_mode: boolean;
  family_mode?: {
    helper_name: string;
    helper_name_kh: string;
    relationship: string;
    relationship_kh: string;
    authority_status: "VERIFIED" | "PENDING";
  };
}

export interface IdentityDocument {
  id: string;
  document_type: DocumentType;
  document_number: string;
  issued_at: string;
  expires_at: string;
  status: DocumentStatus;
}

export interface IdentityCheck {
  id: string;
  requester_id: string;
  requester_name: string;
  requester_name_kh?: string;
  requester_kind: "BANK" | "E_WALLET" | "MFI" | "MINISTRY" | "TELECOM";
  check_type: "EKYC_FACE" | "EKYC_OCR" | "CAMDIGIKEY_LOGIN" | "EKYB_OWNER";
  purpose: "ACCOUNT_OPENING" | "LOAN" | "SIM" | "E_WALLET" | "BUSINESS_REG" | "LOGIN";
  checked_at: string;
  score: number;
  face_moi_score: number;
  liveness_score: number;
  incorrect_fields: string[];
  document_id: string;
  flagged?: boolean;
}

export interface LostReport {
  id: string;
  document_id: string;
  document_number: string;
  reported_at: string;
  status: "ACTIVE" | "RESOLVED";
  location?: string;
}

export interface BusinessRecord {
  id: string;
  legal_name: string;
  legal_name_kh?: string;
  registration_number: string;
  status: "ACTIVE" | "SUSPENDED" | "DISSOLVED";
  company_registration_date: string;
  owner_id: string;
  tax_registration: {
    tin: string | null;
    status: "ACTIVE" | "NONE" | "SUSPENDED";
  };
}

export interface VehicleRecord {
  id: string;
  plate_number: string;
  vehicle_type: "MOTORCYCLE" | "CAR" | "TRUCK";
  make_model: string;
  status: "REGISTERED" | "SUSPENDED" | "TRANSFER_PENDING";
  registered_at: string;
}

export interface EmploymentRecord {
  id: string;
  employer_name: string;
  employer_name_kh?: string;
  programme_code: "NSSF";
  status: "ACTIVE" | "INACTIVE" | "EXPIRED";
  valid_until: string;
  payment_status: "PAID" | "PENDING" | "FAILED";
  payment_amount_khr: number;
  last_payment_period: string;
}

export interface ServiceApplication {
  id: string;
  service_id: string;
  service_name: string;
  service_name_kh?: string;
  ministry: MinistryCode;
  submitted_at: string;
  status: "SUBMITTED" | "IN_REVIEW" | "APPROVED" | "REJECTED";
}

export interface HouseholdLink {
  id: string;
  member_person_id: string;
  member_name: string;
  member_name_kh: string;
  relationship: "PARENT" | "GUARDIAN" | "GRANDCHILD" | "SPOUSE";
  authority_status: "VERIFIED" | "PENDING";
}

export interface FootprintResponse {
  person: PersonProfile;
  documents: IdentityDocument[];
  checks: IdentityCheck[];
  lostReports: LostReport[];
  businesses: BusinessRecord[];
  vehicles: VehicleRecord[];
  employment: EmploymentRecord[];
  applications: ServiceApplication[];
  households?: HouseholdLink[];
  lastSyncedAt: string;
}

export interface AlertEvidence {
  institutionName?: string;
  checkType?: string;
  purpose?: string;
  checkedAt?: string;
  faceMoiScore?: number;
  livenessScore?: number;
  incorrectFields?: string[];
  reportedLostAt?: string;
  documentNumber?: string;
  businessName?: string;
  registrationDate?: string;
  taxStatus?: string;
  plateNumber?: string;
}

export interface AlertItem {
  id: string;
  personId: string;
  rule: AlertRule;
  level: AlertLevel;
  title: string;
  title_kh: string;
  detail: string;
  detail_kh: string;
  recordRef: {
    type: "identity_verification" | "business" | "vehicle" | "application" | "employment";
    id: string;
  };
  routedTo: MinistryCode;
  alsoNotify?: MinistryCode[];
  createdAt: string;
  response: AlertResponseType;
  reason?: string;
  caseId?: string;
  caseStatus?: "SUBMITTED" | "ROUTED" | "UNDER_REVIEW" | "RESOLVED";
  evidence?: AlertEvidence;
}

export interface AlertRespondPayload {
  response: "me" | "not_me";
  reason?: string;
}

export interface AlertRespondResult {
  alertId: string;
  response: "me" | "not_me";
  caseId?: string;
  routedTo?: MinistryCode;
  status?: "SUBMITTED" | "ROUTED";
  signalStatus?: SignalStatus;
  createdAt: string;
}

export interface DisputeHistoryEvent {
  at: string;
  label: string;
  label_kh: string;
  actor: string;
  done: boolean;
}

export interface DisputeCase {
  caseId: string;
  personId: string;
  alertId: string;
  title: string;
  title_kh: string;
  routedTo: MinistryCode;
  alsoNotify?: MinistryCode[];
  status: "SUBMITTED" | "ROUTED" | "UNDER_REVIEW" | "RESOLVED";
  createdAt: string;
  reason?: string;
  signalStatus: SignalStatus;
  history: DisputeHistoryEvent[];
}

export interface BankSignalResponse {
  idNumber: string;
  status: SignalStatus;
  since?: string;
  recommendation: "ALLOW" | "HOLD_VERIFY" | "BLOCK";
  checkedAt: string;
  matchedPersonaHint?: string;
}

export interface SimulateCheckPayload {
  personId: string;
  requesterId: string;
  requesterName: string;
  requesterKind?: "BANK" | "E_WALLET" | "MFI";
  purpose?: "ACCOUNT_OPENING" | "LOAN" | "E_WALLET" | "SIM";
  faceScore: number;
}

export interface SimulateCheckResult {
  check: IdentityCheck;
  alertsCreated: AlertItem[];
}

export interface NbcInstitutionSummary {
  institutionId: string;
  institution: string;
  institution_kh: string;
  kind: "BANK" | "E_WALLET" | "MFI";
  checks: number;
  disputes: number;
  disputeRate: number;
  trend: "SPIKE" | "WATCH" | "NORMAL";
}

