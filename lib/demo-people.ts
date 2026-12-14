import { usingCamdx } from "@/lib/source-select";
import type { DemoPerson } from "@/lib/types";

/** Real CamDX sandbox people (shown when the sandbox is reachable). */
export const SANDBOX_PEOPLE: DemoPerson[] = [
  { personId: "PERSON-0001", name: "MAO Socheata", nameKh: "ម៉ៅ សុជាតា", story: "Reported her national ID lost. Watch what happens when someone uses it." },
  { personId: "PERSON-0055", name: "KEO Ratanak", nameKh: "កែវ រតនៈ", story: "Verified guardian of MAO Socheata. Family mode." },
  { personId: "PERSON-0002", name: "KEO Sophea", nameKh: "កែវ សុភា", story: "Clean footprint: nothing to worry about." },
  { personId: "PERSON-0006", name: "LY Sreymom", nameKh: "លី ស្រីមុំ", story: "An ID check where her date of birth didn't match." },
];

/** Seeded people. Srey and Rithy always appear; Sokha and Dara stand in for the sandbox when offline. */
export const SEEDED_PEOPLE: DemoPerson[] = [
  { personId: "p-srey", name: "Grandma Srey", nameKh: "យាយស្រី", story: "Listed as owner of a company she never registered." },
  { personId: "p-rithy", name: "Rithy", nameKh: "រិទ្ធី", story: "Grandma Srey's grandson. Watches her footprint in family mode." },
];

export const OFFLINE_PEOPLE: DemoPerson[] = [
  { personId: "p-dara", name: "Dara", nameKh: "តារា", story: "Lost his wallet. Someone used his ID." },
  { personId: "p-sokha", name: "Sokha", nameKh: "សុខា", story: "Small business owner. Clean footprint." },
];

/** Who appears on the login screen right now. */
export function listDemoPeople(): DemoPerson[] {
  return usingCamdx() ? [...SANDBOX_PEOPLE, ...SEEDED_PEOPLE] : [...OFFLINE_PEOPLE, ...SEEDED_PEOPLE];
}

export function isDemoPerson(personId: string): boolean {
  return listDemoPeople().some((p) => p.personId === personId);
}
