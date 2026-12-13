import { expect, test } from "vitest";
import { copy } from "@/lib/i18n";

test("km has every en key and no empty strings", () => {
  expect(Object.keys(copy.km).sort()).toEqual(Object.keys(copy.en).sort());
  for (const v of Object.values(copy.km)) expect(String(v).trim()).not.toBe("");
});
