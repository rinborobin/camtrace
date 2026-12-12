import { DEMO_INSTITUTIONS } from "@/lib/institutions";
import type {
  Coverage,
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

export type Seed = {
  people: Person[];
  documents: IdentityDocument[];
  verifications: Verification[];
  lostReports: LostReport[];
  organizations: Organization[];
  taxRegistrations: TaxRegistration[];
  vehicles: Vehicle[];
  coverages: Coverage[];
  payments: PaymentStatus[];
  applications: ServiceApplication[];
  relationships: HouseholdRelationship[];
};

const DAY = 24 * 60 * 60 * 1000;

/** Seeded demo people (IDs start with `p-`). All dates are relative to `now`. */
export function createSeed(now: Date): Seed {
  const daysAgo = (n: number) => new Date(now.getTime() - n * DAY).toISOString();

  const person = (id: string, full_name: string, full_name_kh: string, dob: string): Person => ({
    id,
    full_name,
    full_name_kh,
    dob,
    identity_status: "VERIFIED",
  });

  const check = (
    id: string,
    person_id: string,
    requester_id: string,
    days: number,
    face: number,
    document_id: string,
  ): Verification => ({
    id,
    person_id,
    requester_id,
    check_type: "INFO_FACE_IDCARD",
    checked_at: daysAgo(days),
    score: face,
    face_moi_score: face,
    liveness_score: null,
    incorrect_fields: [],
    document_id,
  });

  return {
    people: [
      person("p-sokha", "Sokha Chan", "ចាន់ សុខា", "1991-05-20"),
      person("p-dara", "Dara Sok", "សុខ តារា", "1998-04-02"),
      person("p-srey", "Srey Mao", "ម៉ៅ ស្រី", "1959-09-09"),
      person("p-rithy", "Rithy Mao", "ម៉ៅ រិទ្ធី", "2001-02-14"),
    ],
    documents: [
      { id: "d-sokha-1", person_id: "p-sokha", document_type: "NATIONAL_ID", document_number: "010000001", status: "VALID" },
      { id: "d-dara-1", person_id: "p-dara", document_type: "NATIONAL_ID", document_number: "010000002", status: "LOST" },
      { id: "d-srey-1", person_id: "p-srey", document_type: "NATIONAL_ID", document_number: "010000003", status: "VALID" },
      { id: "d-rithy-1", person_id: "p-rithy", document_type: "NATIONAL_ID", document_number: "010000004", status: "VALID" },
    ],
    verifications: [
      check("v-sokha-1", "p-sokha", "org-angkor-bank", 40, 0.95, "d-sokha-1"),
      check("v-sokha-2", "p-sokha", "org-angkor-bank", 10, 0.95, "d-sokha-1"),
      { ...check("v-dara-1", "p-dara", "org-wallet-x", 1, 0.42, "d-dara-1"), liveness_score: 0.55 },
    ],
    lostReports: [
      { id: "lr-dara-1", person_id: "p-dara", document_id: "d-dara-1", reported_at: daysAgo(7), status: "REPORTED" },
    ],
    organizations: [
      ...DEMO_INSTITUTIONS,
      {
        id: "org-golden-lotus",
        legal_name: "Golden Lotus Trading Co.",
        kind: "BUSINESS",
        status: "ACTIVE",
        company_registration_date: daysAgo(20),
        owner_id: "p-srey",
      },
    ],
    taxRegistrations: [],
    vehicles: [{ id: "veh-sokha-1", person_id: "p-sokha", plate_number: "2A-1234", status: "REGISTERED" }],
    coverages: [],
    payments: [],
    applications: [],
    relationships: [
      { person_id: "p-rithy", related_person_id: "p-srey", type: "GUARDIAN", authority_status: "ACTIVE" },
    ],
  };
}
