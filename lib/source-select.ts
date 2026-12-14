import { CamdxSource, isCamdxConfigured } from "@/lib/camdx";
import { now } from "@/lib/clock";
import { createSeed } from "@/lib/mock/seed";
import { MockSource } from "@/lib/mock/source";
import type { DataSource } from "@/lib/source";

/** Sandbox person IDs look like PERSON-0001; anything else never reaches CamDX. */
export const SANDBOX_ID = /^PERSON-\d{4}$/;

const g = globalThis as typeof globalThis & { __camtraceMock?: MockSource };

function mockSource(): MockSource {
  g.__camtraceMock ??= new MockSource(createSeed(now()));
  return g.__camtraceMock;
}

/** Re-seed mock data with the current clock (tests, demo reset). */
export function resetMockSource(): void {
  g.__camtraceMock = new MockSource(createSeed(now()));
}

export function usingCamdx(): boolean {
  return process.env.USE_MOCK !== "true" && isCamdxConfigured();
}

/**
 * Seeded `p-` people always use mock data. Sandbox IDs use CamDX unless USE_MOCK=true
 * (offline: seeded people only) or CamDX isn't configured.
 */
export function getDataSource(personId: string): DataSource {
  if (SANDBOX_ID.test(personId) && usingCamdx()) return new CamdxSource();
  return mockSource();
}
