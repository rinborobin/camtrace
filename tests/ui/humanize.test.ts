import { expect, test } from "vitest";
import { humanize } from "@/components/dashboard/FootprintSections";

test("turns record codes into sentence case and keeps acronyms", () => {
  expect(humanize("TRANSFER_PENDING")).toBe("Transfer pending");
  expect(humanize("NATIONAL_ID")).toBe("National ID");
  expect(humanize("nssf_coverage")).toBe("NSSF coverage");
  expect(humanize("VALID")).toBe("Valid");
});
