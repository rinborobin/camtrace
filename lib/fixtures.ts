/**
 * Sample responses for routes that aren't real yet. Only the NBC summary remains (V4 replaces it).
 * Don't rely on these values in the frontend.
 */
import type { NbcRow } from "@/lib/types";

export const fixtureNbcSummary: NbcRow[] = [
  { institution: "Wallet X", checks: 2, disputes: 1, disputeRate: 0.5 },
  { institution: "Angkor Demo Bank", checks: 3, disputes: 0, disputeRate: 0 },
];
