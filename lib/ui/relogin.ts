import { ApiRequestError } from "@/lib/api";

/** Runs fn; on a 401, signs the citizen back in once and retries once. */
export async function retryAfterRelogin<T>(
  fn: () => Promise<T>,
  relogin: () => Promise<boolean>,
): Promise<T> {
  try {
    return await fn();
  } catch (err) {
    if (!(err instanceof ApiRequestError) || err.status !== 401) throw err;
    if (!(await relogin())) throw err;
    return fn();
  }
}
