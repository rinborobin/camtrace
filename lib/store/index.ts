import { mkdirSync } from "node:fs";
import { dirname } from "node:path";
import { SqliteStore } from "@/lib/store/sqlite";
import type { Store } from "@/lib/store/types";

export type { Store } from "@/lib/store/types";

const g = globalThis as typeof globalThis & { __camtraceStore?: Store };

/** The app's store: SQLite at DATABASE_PATH (default data/camtrace.db). Tests use ":memory:". */
export function getStore(): Store {
  if (!g.__camtraceStore) {
    const path = process.env.DATABASE_PATH || "data/camtrace.db";
    if (path !== ":memory:") mkdirSync(dirname(path), { recursive: true });
    g.__camtraceStore = new SqliteStore(path);
  }
  return g.__camtraceStore;
}
