import type { Verification } from "@/lib/types";

/** CamTrace's own data. Never holds CamDX record contents. */
export interface Store {
  enroll(personId: string): Promise<void>;
  enrolled(): Promise<string[]>;
  addSimulatedCheck(check: Verification): Promise<void>;
  simulatedChecks(personId: string): Promise<Verification[]>;
  /** Delete everything (tests and demo reset). */
  reset(): Promise<void>;
}
