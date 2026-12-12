import { expect, test } from "vitest";
import { firstName } from "@/lib/ui/names";

test("family name in capitals comes first in sandbox names", () => {
  expect(firstName("MAO Socheata")).toBe("Socheata");
  expect(firstName("KEO Sophea")).toBe("Sophea");
});

test("seeded names are given name first", () => {
  expect(firstName("Srey Mao")).toBe("Srey");
});

test("single names stay as they are", () => {
  expect(firstName("Rithy")).toBe("Rithy");
  expect(firstName("  Dara ")).toBe("Dara");
});
