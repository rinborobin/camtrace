import { expect, test } from "vitest";
import { viewingAs } from "@/lib/ui/guardian";

test("viewing your own record is not guardian view", () => {
  expect(viewingAs({ role: "citizen", personId: "p-rithy" }, "p-rithy")).toEqual({
    signedInPersonId: "p-rithy",
    isGuardianView: false,
  });
});

test("a citizen viewing someone else is guardian view", () => {
  expect(viewingAs({ role: "citizen", personId: "p-rithy" }, "p-srey")).toEqual({
    signedInPersonId: "p-rithy",
    isGuardianView: true,
  });
});

test("bank, nbc or no session is never guardian view", () => {
  expect(viewingAs({ role: "bank", institution: "org-angkor-bank" }, "p-srey")).toEqual({
    signedInPersonId: null,
    isGuardianView: false,
  });
  expect(viewingAs(null, "p-srey")).toEqual({ signedInPersonId: null, isGuardianView: false });
});
