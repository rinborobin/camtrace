import type { Organization } from "@/lib/types";

/**
 * Banks and e-wallets used by the demo. The sandbox has no financial institutions
 * (only government departments run ID checks), so these exist only in CamTrace.
 */
export const DEMO_INSTITUTIONS: Organization[] = [
  { id: "org-wallet-x", legal_name: "Wallet X", kind: "EWALLET", status: "ACTIVE" },
  { id: "org-angkor-bank", legal_name: "Angkor Demo Bank", kind: "BANK", status: "ACTIVE" },
];

export function findDemoInstitution(id: string): Organization | null {
  return DEMO_INSTITUTIONS.find((o) => o.id === id) ?? null;
}

/** Institution kinds whose disputes also go to NBC. */
export const FINANCIAL_KINDS = new Set(["BANK", "EWALLET", "MFI"]);
