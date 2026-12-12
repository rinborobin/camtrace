let override: (() => Date) | null = null;

/** Current time. Use this instead of `new Date()` so tests can fix the clock. */
export function now(): Date {
  return override ? override() : new Date();
}

/** Test helper: pass a function to fix the clock, or `null` to restore real time. */
export function setClock(fn: (() => Date) | null): void {
  override = fn;
}
