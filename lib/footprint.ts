import { findDemoInstitution } from "@/lib/institutions";
import type { DataSource } from "@/lib/source";
import { getDataSource } from "@/lib/source-select";
import { getStore } from "@/lib/store";
import type { BusinessItem, CheckItem, Footprint, Organization, Verification } from "@/lib/types";

async function resolveRequesters(src: DataSource, checks: Verification[]): Promise<Map<string, Organization | null>> {
  const ids = [...new Set(checks.map((c) => c.requester_id))];
  const entries = await Promise.all(
    ids.map(async (id): Promise<[string, Organization | null]> => {
      const demo = findDemoInstitution(id);
      if (demo) return [id, demo];
      try {
        return [id, await src.getOrganization(id)];
      } catch {
        return [id, null]; // a missing name must not break the footprint
      }
    }),
  );
  return new Map(entries);
}

const byNewest = (a: CheckItem, b: CheckItem) => new Date(b.checked_at).getTime() - new Date(a.checked_at).getTime();

/** Everything under one person's ID, fetched live (CamDX or seed) plus CamTrace's simulated checks. Null if unknown. */
export async function buildFootprint(personId: string, { enroll = true }: { enroll?: boolean } = {}): Promise<Footprint | null> {
  const src = getDataSource(personId);
  const person = await src.getPerson(personId);
  if (!person) return null;

  const store = getStore();
  const [documents, verifications, lostReports, organizations, vehicles, employment, payments, applications, simulated] =
    await Promise.all([
      src.getDocuments(personId),
      src.getVerifications(personId),
      src.getLostReports(personId),
      src.getOrganizations(personId),
      src.getVehicles(personId),
      src.getCoverages(personId),
      src.getPaymentStatuses(personId),
      src.getApplications(personId),
      store.simulatedChecks(personId),
    ]);

  const businesses: BusinessItem[] = await Promise.all(
    organizations.map(async (org) => {
      const regs = await src.getTaxRegistrations(org.id);
      return { ...org, tax: regs.find((t) => t.status === "ACTIVE") ?? regs[0] ?? null };
    }),
  );

  const all = [...verifications.map((v) => ({ v, simulated: false })), ...simulated.map((v) => ({ v, simulated: true }))];
  const requesters = await resolveRequesters(src, all.map((x) => x.v));
  const checks: CheckItem[] = all
    .map(({ v, simulated: isSim }) => {
      const org = requesters.get(v.requester_id) ?? null;
      return { ...v, requesterName: org?.legal_name || v.requester_id, requesterKind: org?.kind ?? null, simulated: isSim };
    })
    .sort(byNewest);

  if (enroll) await store.enroll(personId);
  return { person, documents, checks, lostReports, businesses, vehicles, employment, payments, applications };
}
