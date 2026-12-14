import type { CheckItem, Footprint, RuleHit } from "@/lib/types";

/** Risk rules (CamTrace.md §8). Pure functions over a footprint; thresholds are demo defaults. */

const LOW_SCORE = 0.6;
const NEW_BUSINESS_DAYS = 30;
const DAY_MS = 24 * 60 * 60 * 1000;

const FIELD_LABELS: Record<string, string> = {
  dob: "date of birth",
  full_name: "full name",
  full_name_kh: "Khmer name",
  gender: "gender",
  document_number: "ID number",
};

/** "12 Dec 2026", in Cambodia time. */
export function formatDate(iso: string): string {
  return new Date(iso).toLocaleDateString("en-GB", {
    day: "numeric",
    month: "short",
    year: "numeric",
    timeZone: "Asia/Phnom_Penh",
  });
}

const time = (iso: string | undefined) => (iso ? new Date(iso).getTime() : NaN);
const isLow = (score: number | null) => score !== null && score < LOW_SCORE;
const fieldLabel = (f: string) => FIELD_LABELS[f] ?? f.replace(/_/g, " ");

function usedAfterLost(fp: Footprint): RuleHit[] {
  const lostDocIds = new Set(fp.documents.filter((d) => d.status === "LOST").map((d) => d.id));
  const reports = fp.lostReports.filter((r) => lostDocIds.has(r.document_id));
  return fp.checks.flatMap((c): RuleHit[] => {
    const earlier = reports.filter(
      (r) => (!c.document_id || r.document_id === c.document_id) && time(r.reported_at) < time(c.checked_at),
    );
    if (earlier.length === 0) return [];
    const first = earlier.reduce((a, b) => (time(a.reported_at) <= time(b.reported_at) ? a : b));
    return [
      {
        rule: "used_after_lost",
        level: "high",
        title: `${c.requesterName} checked your reported-lost ID`,
        detail: `Checked on ${formatDate(c.checked_at)}, after you reported this ID lost on ${formatDate(first.reported_at)}.`,
        recordRef: { type: "verification", id: c.id },
      },
    ];
  });
}

function scoreText(c: CheckItem): string {
  const parts: string[] = [];
  if (c.face_moi_score !== null) parts.push(`Face match ${c.face_moi_score}`);
  if (c.liveness_score !== null) parts.push(`liveness ${c.liveness_score}`);
  const text = parts.join(", ");
  return text.charAt(0).toUpperCase() + text.slice(1) + ".";
}

function failedFaceMatch(fp: Footprint): RuleHit[] {
  return fp.checks.flatMap((c): RuleHit[] => {
    const lowScore = isLow(c.face_moi_score) || isLow(c.liveness_score);
    const badFields = c.incorrect_fields.length > 0;
    if (!lowScore && !badFields) return [];
    const checked = `Checked on ${formatDate(c.checked_at)}.`;
    return [
      {
        rule: "failed_face_match",
        level: "high",
        title: lowScore
          ? `${c.requesterName} checked your ID, face match low`
          : `${c.requesterName} checked your ID, details didn't match`,
        detail: lowScore
          ? `${checked} ${scoreText(c)}`
          : `${checked} These details didn't match: ${c.incorrect_fields.map(fieldLabel).join(", ")}.`,
        recordRef: { type: "verification", id: c.id },
      },
    ];
  });
}

function newBusiness(fp: Footprint, now: Date): RuleHit[] {
  return fp.businesses.flatMap((b): RuleHit[] => {
    const registered = time(b.company_registration_date);
    const age = now.getTime() - registered;
    if (b.owner_id !== fp.person.id || Number.isNaN(registered) || age < 0 || age > NEW_BUSINESS_DAYS * DAY_MS) return [];
    return [
      {
        rule: "new_business",
        level: "confirm",
        title: `You are listed as owner of ${b.legal_name}`,
        detail: `Registered on ${formatDate(b.company_registration_date!)} with you as the owner.`,
        recordRef: { type: "organization", id: b.id },
      },
    ];
  });
}

function ghostCompany(fp: Footprint): RuleHit[] {
  return fp.businesses.flatMap((b): RuleHit[] => {
    if (b.status !== "ACTIVE" || b.tax?.status === "ACTIVE") return [];
    return [
      {
        rule: "ghost_company",
        level: "medium",
        title: `${b.legal_name} has no tax registration`,
        detail: "Listed as active, but there is no active tax registration.",
        recordRef: { type: "organization", id: b.id },
      },
    ];
  });
}

export function runRules(fp: Footprint, now: Date): RuleHit[] {
  return [...usedAfterLost(fp), ...failedFaceMatch(fp), ...newBusiness(fp, now), ...ghostCompany(fp)];
}
