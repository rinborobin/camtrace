/**
 * V0 sample responses so the frontend can build every screen before the real backend lands.
 * Each route switches to real data in a later milestone; docs/api.md marks which routes are still `stub`.
 * Don't rely on these IDs or dates in the frontend.
 */
import type {
  Alert,
  CheckItem,
  DemoPerson,
  Dispute,
  Footprint,
  HouseholdMember,
  NbcRow,
  Session,
  Signal,
} from "@/lib/types";

export const fixtureDemoPeople: DemoPerson[] = [
  { personId: "p-sokha", name: "Sokha", nameKh: "សុខា", story: "Small business owner. Clean footprint." },
  { personId: "p-dara", name: "Dara", nameKh: "តារា", story: "Lost his wallet. Someone used his ID." },
  { personId: "p-srey", name: "Grandma Srey", nameKh: "យាយស្រី", story: "Used as a proxy for a company she never registered." },
  { personId: "p-rithy", name: "Rithy", nameKh: "រិទ្ធី", story: "Grandma Srey's grandson. Watches her footprint in family mode." },
];

export const fixtureSession: Session = { role: "citizen", personId: "p-dara" };

const walletXCheck: CheckItem = {
  id: "v-dara-1",
  person_id: "p-dara",
  requester_id: "org-wallet-x",
  check_type: "EKYC",
  checked_at: "2026-12-12T08:30:00.000Z",
  score: 0.42,
  face_moi_score: 0.42,
  liveness_score: 0.55,
  incorrect_fields: [],
  document_id: "d-dara-1",
  requesterName: "Wallet X",
  requesterKind: "EWALLET",
  simulated: false,
};

export const fixtureFootprint: Footprint = {
  person: {
    id: "p-dara",
    full_name: "Dara Sok",
    full_name_kh: "សុខ តារា",
    dob: "1998-04-02",
    identity_status: "ACTIVE",
  },
  documents: [
    { id: "d-dara-1", person_id: "p-dara", document_type: "NATIONAL_ID", document_number: "010000002", status: "LOST" },
  ],
  checks: [
    walletXCheck,
    {
      id: "v-dara-0",
      person_id: "p-dara",
      requester_id: "org-angkor-bank",
      check_type: "EKYC",
      checked_at: "2026-10-01T03:00:00.000Z",
      score: 0.96,
      face_moi_score: 0.96,
      liveness_score: 0.98,
      incorrect_fields: [],
      document_id: "d-dara-1",
      requesterName: "Angkor Demo Bank",
      requesterKind: "BANK",
      simulated: false,
    },
  ],
  lostReports: [
    { id: "lr-dara-1", person_id: "p-dara", document_id: "d-dara-1", reported_at: "2026-12-06T02:00:00.000Z", status: "OPEN" },
  ],
  businesses: [
    {
      id: "org-dara-coffee",
      legal_name: "Dara Coffee Cart",
      kind: "COMPANY",
      status: "ACTIVE",
      company_registration_date: "2024-03-15",
      owner_id: "p-dara",
      tax: { id: "tax-1", organization_id: "org-dara-coffee", tin: "K001-123456789", status: "ACTIVE" },
    },
  ],
  vehicles: [{ id: "veh-1", person_id: "p-dara", plate_number: "2B-5678", status: "REGISTERED" }],
  employment: [
    { id: "cov-1", person_id: "p-dara", programme_code: "NSSF", status: "ACTIVE", valid_until: "2027-06-30", employer_id: "org-angkor-bank" },
  ],
  payments: [{ id: "pay-1", person_id: "p-dara", status: "PAID", amount: 12.5 }],
  applications: [
    { id: "app-1", person_id: "p-dara", service_id: "ID_CARD_REPLACEMENT", submitted_at: "2026-12-06T03:00:00.000Z", status: "SUBMITTED" },
  ],
};

export const fixtureAlerts: Alert[] = [
  {
    id: "al-1",
    personId: "p-dara",
    key: "used_after_lost:verification:v-dara-1",
    rule: "used_after_lost",
    level: "high",
    title: "Wallet X checked your reported-lost ID",
    detail: "Checked on 12 Dec 2026, after you reported this ID lost on 6 Dec 2026.",
    recordRef: { type: "verification", id: "v-dara-1" },
    createdAt: "2026-12-12T08:31:00.000Z",
    response: null,
    caseId: null,
  },
  {
    id: "al-2",
    personId: "p-dara",
    key: "failed_face_match:verification:v-dara-1",
    rule: "failed_face_match",
    level: "high",
    title: "Wallet X checked your ID, face match low",
    detail: "Checked on 12 Dec 2026. Face match 0.42, liveness 0.55.",
    recordRef: { type: "verification", id: "v-dara-1" },
    createdAt: "2026-12-12T08:31:00.000Z",
    response: null,
    caseId: null,
  },
];

export const fixtureHousehold: HouseholdMember[] = [
  { personId: "p-srey", name: "Grandma Srey", type: "GUARDIAN", authorityStatus: "ACTIVE" },
];

export const fixtureDispute: Dispute = {
  caseId: "CT-DEMO01",
  personId: "p-dara",
  alertId: "al-1",
  recordRef: { type: "verification", id: "v-dara-1" },
  requesterName: "Wallet X",
  reason: null,
  routedTo: ["MOI", "NBC"],
  status: "ROUTED",
  createdAt: "2026-12-12T08:35:00.000Z",
  history: [
    { at: "2026-12-12T08:35:00.000Z", status: "RECEIVED", note: "Report received" },
    { at: "2026-12-12T08:35:00.000Z", status: "ROUTED", note: "Sent to MOI, NBC" },
  ],
};

export const fixtureSignal: Signal = { status: "DISPUTED", since: "2026-12-12T08:35:00.000Z" };

export const fixtureSimulatedCheck: CheckItem = {
  ...walletXCheck,
  id: "sim-demo",
  checked_at: "2026-12-12T09:00:00.000Z",
  simulated: true,
};

export const fixtureNbcSummary: NbcRow[] = [
  { institution: "Wallet X", checks: 2, disputes: 1, disputeRate: 0.5 },
  { institution: "Angkor Demo Bank", checks: 3, disputes: 0, disputeRate: 0 },
];
