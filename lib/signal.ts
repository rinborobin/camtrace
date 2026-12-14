import { createHash, timingSafeEqual } from "node:crypto";
import { OFFLINE_PEOPLE, SANDBOX_PEOPLE, SEEDED_PEOPLE } from "@/lib/demo-people";
import { UpstreamError } from "@/lib/http";
import { getDataSource, usingCamdx } from "@/lib/source-select";
import { getStore } from "@/lib/store";
import type { IdentityDocument, Signal } from "@/lib/types";

/** Normalise an ID number the way banks type it: trimmed, upper case. */
export const normaliseIdNumber = (raw: string) => raw.trim().toUpperCase();

export const hashIdNumber = (raw: string) => createHash("sha256").update(normaliseIdNumber(raw)).digest("hex");

/** People whose IDs CamTrace knows: everyone enrolled, plus the demo cast. */
async function candidates(): Promise<string[]> {
  const demo = [...(usingCamdx() ? SANDBOX_PEOPLE : OFFLINE_PEOPLE), ...SEEDED_PEOPLE].map((p) => p.personId);
  return [...new Set([...(await getStore().enrolled()), ...demo])];
}

/**
 * Find the document with this number among all candidates (in parallel).
 * If it isn't found and any candidate couldn't be checked, throw 502: answering CLEAR
 * would tell a bank to proceed on an ID we simply couldn't see.
 */
async function findDocument(idNumber: string): Promise<IdentityDocument | null> {
  const wanted = normaliseIdNumber(idNumber);
  const results = await Promise.allSettled(
    (await candidates()).map((personId) => getDataSource(personId).getDocuments(personId)),
  );
  for (const r of results) {
    if (r.status !== "fulfilled") continue;
    const doc = r.value.find((d) => normaliseIdNumber(d.document_number) === wanted);
    if (doc) return doc;
  }
  if (results.some((r) => r.status === "rejected")) {
    throw new UpstreamError("Couldn't reach every record source; try the check again");
  }
  return null;
}

/**
 * The disputed-ID signal banks check before opening an account. Status only, never personal data.
 * DISPUTED (owner reported misuse) > LOST (this document reported lost) > CLEAR. Unknown numbers are CLEAR.
 */
export async function getSignal(idNumber: string): Promise<Signal> {
  const doc = await findDocument(idNumber);
  if (!doc) return { status: "CLEAR" };

  const open = (await getStore().disputesForPerson(doc.person_id)).filter((d) => d.status !== "RESOLVED");
  if (open.length > 0) {
    const since = open.map((d) => d.createdAt).sort()[0];
    return { status: "DISPUTED", since };
  }

  if (doc.status === "LOST") {
    const reports = await getDataSource(doc.person_id).getLostReports(doc.person_id);
    const times = reports
      .filter((r) => r.document_id === doc.id)
      .map((r) => new Date(r.reported_at).getTime())
      .filter((t) => !Number.isNaN(t))
      .sort((a, b) => a - b);
    return times.length > 0 ? { status: "LOST", since: new Date(times[0]).toISOString() } : { status: "LOST" };
  }

  return { status: "CLEAR" };
}

/** Institution name for a valid `x-api-key`, from BANK_API_KEYS="key1:Name One,key2:Name Two". */
export function institutionForApiKey(key: string | null): string | null {
  if (!key) return null;
  for (const entry of (process.env.BANK_API_KEYS ?? "").split(",")) {
    const i = entry.indexOf(":");
    if (i <= 0) continue;
    const expected = Buffer.from(entry.slice(0, i).trim());
    const given = Buffer.from(key);
    if (expected.length === given.length && timingSafeEqual(expected, given)) return entry.slice(i + 1).trim() || "Unnamed bank";
  }
  return null;
}
