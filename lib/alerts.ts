import { now } from "@/lib/clock";
import { buildFootprint } from "@/lib/footprint";
import { runRules } from "@/lib/rules";
import { getStore } from "@/lib/store";
import { notify } from "@/lib/telegram";
import type { Alert } from "@/lib/types";

/**
 * The "poll": fetch the footprint live, run the risk rules, store alerts that are new.
 * Stands in for the proposed IDENTITY_CHECKED event. Null if the person is unknown.
 */
export async function refreshAlerts(personId: string): Promise<{ alerts: Alert[]; created: Alert[] } | null> {
  const footprint = await buildFootprint(personId);
  if (!footprint) return null;
  const { all, created } = await getStore().upsertAlerts(personId, runRules(footprint, now()));
  await Promise.all(created.map((a) => notify(footprint.person.full_name, a))); // notify() never throws
  return { alerts: all, created };
}
