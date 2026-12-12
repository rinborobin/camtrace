import type { Alert, AlertResponse, Dispute, RecordRef, RuleHit, SignalStatus, Verification } from "@/lib/types";

export type SignalCheckRow = { institution: string; idNumberHash: string; status: SignalStatus; checkedAt: string };

/** CamTrace's own data. Never holds CamDX record contents. */
export interface Store {
  enroll(personId: string): Promise<void>;
  enrolled(): Promise<string[]>;
  addSimulatedCheck(check: Verification): Promise<void>;
  simulatedChecks(personId: string): Promise<Verification[]>;
  /** Insert alerts whose rule + record is new for this person. `all` is newest first. */
  upsertAlerts(personId: string, hits: RuleHit[]): Promise<{ all: Alert[]; created: Alert[] }>;
  listAlerts(personId: string): Promise<Alert[]>;
  getAlert(id: string): Promise<Alert | null>;
  /**
   * Answer an alert atomically: set its response and case ID, and insert `newDispute` if given.
   * False if the alert was already answered.
   */
  recordResponse(alertId: string, response: AlertResponse, caseId: string | null, newDispute: Dispute | null): Promise<boolean>;
  /** The open or closed case already filed for this person's record, if any. */
  disputeForRecord(personId: string, ref: RecordRef): Promise<Dispute | null>;
  getDispute(caseId: string): Promise<Dispute | null>;
  disputesForPerson(personId: string): Promise<Dispute[]>;
  allDisputes(): Promise<Dispute[]>;

  logSignalCheck(institution: string, idNumberHash: string, status: SignalStatus): Promise<void>;
  signalChecks(): Promise<SignalCheckRow[]>;

  /** Delete everything (tests and demo reset). */
  reset(): Promise<void>;
}
