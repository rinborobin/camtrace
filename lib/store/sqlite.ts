import { randomUUID } from "node:crypto";
import { DatabaseSync } from "node:sqlite";
import { now } from "@/lib/clock";
import { SCHEMA, SCHEMA_V2 } from "@/lib/store/schema";
import type { SignalCheckRow, Store } from "@/lib/store/types";
import type { Alert, AlertResponse, Dispute, RecordRef, RuleHit, SignalStatus, Verification } from "@/lib/types";

const TABLES = ["enrollments", "simulated_checks", "alerts", "disputes", "signal_checks"];

type AlertRow = {
  id: string;
  person_id: string;
  key: string;
  rule: string;
  level: string;
  title: string;
  detail: string;
  record_type: string;
  record_id: string;
  created_at: string;
  response: string | null;
  case_id: string | null;
};

type DisputeRow = {
  case_id: string;
  person_id: string;
  alert_id: string;
  record_type: string;
  record_id: string;
  requester_name: string | null;
  reason: string | null;
  routed_to: string;
  status: string;
  created_at: string;
  history: string;
};

export const alertKey = (h: RuleHit) => `${h.rule}:${h.recordRef.type}:${h.recordRef.id}`;

const toAlert = (r: AlertRow): Alert => ({
  id: r.id,
  personId: r.person_id,
  key: r.key,
  rule: r.rule as Alert["rule"],
  level: r.level as Alert["level"],
  title: r.title,
  detail: r.detail,
  recordRef: { type: r.record_type as Alert["recordRef"]["type"], id: r.record_id },
  createdAt: r.created_at,
  response: r.response as AlertResponse | null,
  caseId: r.case_id,
});

const toDispute = (r: DisputeRow): Dispute => ({
  caseId: r.case_id,
  personId: r.person_id,
  alertId: r.alert_id,
  recordRef: { type: r.record_type as Dispute["recordRef"]["type"], id: r.record_id },
  requesterName: r.requester_name,
  reason: r.reason,
  routedTo: JSON.parse(r.routed_to),
  status: r.status as Dispute["status"],
  createdAt: r.created_at,
  history: JSON.parse(r.history),
});

export class SqliteStore implements Store {
  private readonly db: DatabaseSync;

  constructor(path: string) {
    this.db = new DatabaseSync(path);
    this.db.exec("pragma journal_mode = wal; pragma foreign_keys = on;");
    this.db.exec(SCHEMA);
    this.db.exec(SCHEMA_V2);
  }

  private transaction<T>(fn: () => T): T {
    this.db.exec("begin immediate");
    try {
      const result = fn();
      this.db.exec("commit");
      return result;
    } catch (err) {
      this.db.exec("rollback");
      throw err;
    }
  }

  async enroll(personId: string) {
    this.db
      .prepare("insert or ignore into enrollments (person_id, enrolled_at) values (?, ?)")
      .run(personId, now().toISOString());
  }

  async enrolled() {
    const rows = this.db.prepare("select person_id from enrollments order by enrolled_at").all() as { person_id: string }[];
    return rows.map((r) => r.person_id);
  }

  async addSimulatedCheck(check: Verification) {
    this.db
      .prepare("insert into simulated_checks (id, person_id, data, created_at) values (?, ?, ?, ?)")
      .run(check.id, check.person_id, JSON.stringify(check), now().toISOString());
  }

  async simulatedChecks(personId: string) {
    const rows = this.db
      .prepare("select data from simulated_checks where person_id = ? order by created_at")
      .all(personId) as { data: string }[];
    return rows.map((r) => JSON.parse(r.data) as Verification);
  }

  async upsertAlerts(personId: string, hits: RuleHit[]) {
    const insert = this.db.prepare(
      `insert or ignore into alerts (id, person_id, key, rule, level, title, detail, record_type, record_id, created_at)
       values (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    );
    const createdIds = this.transaction(() => {
      const at = now().toISOString();
      const ids: string[] = [];
      for (const h of hits) {
        const id = "al-" + randomUUID();
        const res = insert.run(id, personId, alertKey(h), h.rule, h.level, h.title, h.detail, h.recordRef.type, h.recordRef.id, at);
        if (Number(res.changes) > 0) ids.push(id);
      }
      return ids;
    });
    const all = await this.listAlerts(personId);
    return { all, created: all.filter((a) => createdIds.includes(a.id)) };
  }

  async listAlerts(personId: string) {
    const rows = this.db
      .prepare("select * from alerts where person_id = ? order by created_at desc, rowid desc")
      .all(personId) as AlertRow[];
    return rows.map(toAlert);
  }

  async getAlert(id: string) {
    const row = this.db.prepare("select * from alerts where id = ?").get(id) as AlertRow | undefined;
    return row ? toAlert(row) : null;
  }

  async recordResponse(alertId: string, response: AlertResponse, caseId: string | null, dispute: Dispute | null) {
    return this.transaction(() => {
      const res = this.db
        .prepare("update alerts set response = ?, case_id = ? where id = ? and response is null")
        .run(response, caseId, alertId);
      if (Number(res.changes) === 0) return false;
      if (dispute) {
        this.db
          .prepare(
            `insert into disputes (case_id, person_id, alert_id, record_type, record_id, requester_name, reason, routed_to, status, created_at, history)
             values (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
          )
          .run(
            dispute.caseId,
            dispute.personId,
            dispute.alertId,
            dispute.recordRef.type,
            dispute.recordRef.id,
            dispute.requesterName,
            dispute.reason,
            JSON.stringify(dispute.routedTo),
            dispute.status,
            dispute.createdAt,
            JSON.stringify(dispute.history),
          );
      }
      return true;
    });
  }

  async disputeForRecord(personId: string, ref: RecordRef) {
    const row = this.db
      .prepare("select * from disputes where person_id = ? and record_type = ? and record_id = ? order by created_at limit 1")
      .get(personId, ref.type, ref.id) as DisputeRow | undefined;
    return row ? toDispute(row) : null;
  }

  async getDispute(caseId: string) {
    const row = this.db.prepare("select * from disputes where case_id = ?").get(caseId) as DisputeRow | undefined;
    return row ? toDispute(row) : null;
  }

  async disputesForPerson(personId: string) {
    const rows = this.db.prepare("select * from disputes where person_id = ? order by created_at").all(personId) as DisputeRow[];
    return rows.map(toDispute);
  }

  async allDisputes() {
    return (this.db.prepare("select * from disputes order by created_at").all() as DisputeRow[]).map(toDispute);
  }

  async logSignalCheck(institution: string, idNumberHash: string, status: SignalStatus) {
    this.db
      .prepare("insert into signal_checks (institution, id_number_hash, status, checked_at) values (?, ?, ?, ?)")
      .run(institution, idNumberHash, status, now().toISOString());
  }

  async signalChecks(): Promise<SignalCheckRow[]> {
    const rows = this.db.prepare("select * from signal_checks order by id").all() as {
      institution: string;
      id_number_hash: string;
      status: SignalStatus;
      checked_at: string;
    }[];
    return rows.map((r) => ({ institution: r.institution, idNumberHash: r.id_number_hash, status: r.status, checkedAt: r.checked_at }));
  }

  async reset() {
    for (const t of TABLES) this.db.exec(`delete from ${t}`);
  }
}
