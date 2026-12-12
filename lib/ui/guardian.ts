import type { Session } from "@/lib/types";

export function viewingAs(
  session: Session | null,
  viewedPersonId: string,
): { signedInPersonId: string | null; isGuardianView: boolean } {
  if (session?.role !== "citizen") return { signedInPersonId: null, isGuardianView: false };
  return { signedInPersonId: session.personId, isGuardianView: session.personId !== viewedPersonId };
}
