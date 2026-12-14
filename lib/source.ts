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

/** Where citizen records come from: the CamDX sandbox, or seeded mock data. */
export interface DataSource {
  getPerson(id: string): Promise<Person | null>;
  getDocuments(personId: string): Promise<IdentityDocument[]>;
  getVerifications(personId: string): Promise<Verification[]>;
  getLostReports(personId: string): Promise<LostReport[]>;
  /** Organizations the person owns. */
  getOrganizations(personId: string): Promise<Organization[]>;
  getTaxRegistrations(organizationId: string): Promise<TaxRegistration[]>;
  getVehicles(personId: string): Promise<Vehicle[]>;
  /** NSSF coverages only. */
  getCoverages(personId: string): Promise<Coverage[]>;
  getPaymentStatuses(personId: string): Promise<PaymentStatus[]>;
  getApplications(personId: string): Promise<ServiceApplication[]>;
  /** Relationships where the person is `person_id` (e.g. they are the guardian). */
  getHouseholdRelationships(personId: string): Promise<HouseholdRelationship[]>;
  /** Any organization by ID, e.g. to name who checked an ID. */
  getOrganization(id: string): Promise<Organization | null>;
}
