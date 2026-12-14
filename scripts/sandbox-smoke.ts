/**
 * Check the CamDX sandbox end to end for one or more people.
 *   npm run sandbox:smoke -- PERSON-0001 PERSON-0055
 * Prints each section's item count and the first item's keys; exits 1 on any CamDX error.
 * Reads CAMDX_BASE_URL / CAMDX_TOKEN from .env (never prints the token).
 */
import { CamdxSource } from "@/lib/camdx";

async function main() {
  const ids = process.argv.slice(2);
  if (ids.length === 0) {
    console.error("Usage: npm run sandbox:smoke -- PERSON-0001 [PERSON-0002 ...]");
    process.exit(2);
  }
  const src = new CamdxSource();
  let failed = false;

  for (const id of ids) {
    console.log(`\n=== ${id}`);
    try {
      const person = await src.getPerson(id);
      if (!person) {
        console.log("  person: NOT FOUND");
        failed = true;
        continue;
      }
      console.log(`  person: ${person.full_name} / ${person.full_name_kh} (${person.identity_status})`);
      const orgs = await src.getOrganizations(id);
      const sections: [string, unknown[]][] = [
        ["documents", await src.getDocuments(id)],
        ["verifications", await src.getVerifications(id)],
        ["lostReports", await src.getLostReports(id)],
        ["organizations", orgs],
        ["taxRegistrations", (await Promise.all(orgs.map((o) => src.getTaxRegistrations(o.id)))).flat()],
        ["vehicles", await src.getVehicles(id)],
        ["coverages", await src.getCoverages(id)],
        ["payments", await src.getPaymentStatuses(id)],
        ["applications", await src.getApplications(id)],
        ["relationships", await src.getHouseholdRelationships(id)],
      ];
      for (const [name, items] of sections) {
        const first = items[0] as Record<string, unknown> | undefined;
        console.log(`  ${name.padEnd(17)} ${String(items.length).padStart(2)}  ${first ? JSON.stringify(first) : ""}`);
      }
    } catch (err) {
      failed = true;
      console.log(`  ERROR: ${(err as Error).message}`);
    }
  }
  process.exit(failed ? 1 : 0);
}

main();
