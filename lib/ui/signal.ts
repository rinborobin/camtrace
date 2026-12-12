import type { Alert, Footprint, SignalStatus } from "@/lib/types";

/** The bank signal a citizen sees for themselves (same rule the dashboard always used). */
export function deriveSignal(footprint: Footprint, alerts: Alert[]): SignalStatus {
  if (alerts.some((a) => a.response === "not_me")) return "DISPUTED";
  if (footprint.lostReports.length > 0 || footprint.documents.some((d) => d.status === "LOST")) return "LOST";
  return "CLEAR";
}
