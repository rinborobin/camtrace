import { ApiRequestError, loginSession } from "@/lib/api";
import { loadCitizen } from "@/lib/ui/demo-nav";

/**
 * Runs fn; on a 401 (no session) or 403 (signed in as another app's role, e.g. after
 * browser Back from Bank), signs back in once and retries once.
 */
export async function retryAfterRelogin<T>(
  fn: () => Promise<T>,
  relogin: () => Promise<boolean>,
): Promise<T> {
  try {
    return await fn();
  } catch (err) {
    if (!(err instanceof ApiRequestError) || (err.status !== 401 && err.status !== 403)) throw err;
    if (!(await relogin())) throw err;
    return fn();
  }
}

/** Signs the last signed-in citizen back in (after Bank/NBC took over the session). */
export async function reloginSavedCitizen(): Promise<boolean> {
  const saved = loadCitizen();
  if (!saved) return false;
  await loginSession({ role: "citizen", personId: saved.signedInPersonId });
  return true;
}
