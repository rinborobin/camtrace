import type { Alert } from "@/lib/types";

/** One entry per case (a case can cover two alerts from the same check), newest first. */
export function casesFromAlerts(alerts: Alert[]): { caseId: string; alert: Alert }[] {
  const byCase = new Map<string, Alert>();
  for (const a of alerts) {
    if (!a.caseId) continue;
    const seen = byCase.get(a.caseId);
    if (!seen || a.createdAt > seen.createdAt) byCase.set(a.caseId, a);
  }
  return [...byCase.entries()]
    .map(([caseId, alert]) => ({ caseId, alert }))
    .sort((x, y) => y.alert.createdAt.localeCompare(x.alert.createdAt));
}
