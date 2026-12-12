import type { Seed } from "@/lib/mock/seed";
import type { DataSource } from "@/lib/source";

/** DataSource over seeded demo data. Read-only: simulated checks live in the store, not here. */
export class MockSource implements DataSource {
  constructor(private readonly seed: Seed) {}

  async getPerson(id: string) {
    return this.seed.people.find((p) => p.id === id) ?? null;
  }
  async getDocuments(personId: string) {
    return this.seed.documents.filter((d) => d.person_id === personId);
  }
  async getVerifications(personId: string) {
    return this.seed.verifications.filter((v) => v.person_id === personId);
  }
  async getLostReports(personId: string) {
    return this.seed.lostReports.filter((r) => r.person_id === personId);
  }
  async getOrganizations(personId: string) {
    return this.seed.organizations.filter((o) => o.owner_id === personId);
  }
  async getTaxRegistrations(organizationId: string) {
    return this.seed.taxRegistrations.filter((t) => t.organization_id === organizationId);
  }
  async getVehicles(personId: string) {
    return this.seed.vehicles.filter((v) => v.person_id === personId);
  }
  async getCoverages(personId: string) {
    return this.seed.coverages.filter((c) => c.person_id === personId && c.programme_code === "NSSF");
  }
  async getPaymentStatuses(personId: string) {
    return this.seed.payments.filter((p) => p.person_id === personId);
  }
  async getApplications(personId: string) {
    return this.seed.applications.filter((a) => a.person_id === personId);
  }
  async getHouseholdRelationships(personId: string) {
    return this.seed.relationships.filter((r) => r.person_id === personId);
  }
  async getOrganization(id: string) {
    return this.seed.organizations.find((o) => o.id === id) ?? null;
  }
}
