import { DatabaseSync } from "node:sqlite";
import { now } from "@/lib/clock";
import { SCHEMA } from "@/lib/store/schema";
import type { Store } from "@/lib/store/types";
import type { Verification } from "@/lib/types";

const TABLES = ["enrollments", "simulated_checks"];

export class SqliteStore implements Store {
  private readonly db: DatabaseSync;

  constructor(path: string) {
    this.db = new DatabaseSync(path);
    this.db.exec("pragma journal_mode = wal; pragma foreign_keys = on;");
    this.db.exec(SCHEMA);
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

  async reset() {
    for (const t of TABLES) this.db.exec(`delete from ${t}`);
  }
}
