import { afterEach, expect, it } from "vitest";
import { now, setClock } from "@/lib/clock";

afterEach(() => setClock(null));

it("returns the override while set, real time after reset", () => {
  setClock(() => new Date("2026-12-13T09:00:00Z"));
  expect(now().toISOString()).toBe("2026-12-13T09:00:00.000Z");
  setClock(null);
  expect(Math.abs(now().getTime() - Date.now())).toBeLessThan(1000);
});
