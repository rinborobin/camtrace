import { describe, expect, test } from "vitest";
import { appForPath, loadCitizen, planSwitch, saveCitizen } from "@/lib/ui/demo-nav";

function memoryStorage(): Storage {
  const m = new Map<string, string>();
  return {
    get length() { return m.size; },
    clear: () => m.clear(),
    getItem: (k) => (m.has(k) ? m.get(k)! : null),
    key: (i) => [...m.keys()][i] ?? null,
    removeItem: (k) => void m.delete(k),
    setItem: (k, v) => void m.set(k, String(v)),
  };
}

describe("appForPath", () => {
  test("maps routes to apps", () => {
    expect(appForPath("/bank")).toBe("bank");
    expect(appForPath("/nbc")).toBe("nbc");
    expect(appForPath("/dashboard/PERSON-0001")).toBe("citizen");
    expect(appForPath("/")).toBe("citizen");
  });
});

describe("planSwitch", () => {
  test("switching to bank logs in as bank", () => {
    expect(planSwitch("bank", null)).toEqual({ login: { role: "bank" }, href: "/bank" });
  });
  test("switching to nbc logs in as nbc", () => {
    expect(planSwitch("nbc", null)).toEqual({ login: { role: "nbc" }, href: "/nbc" });
  });
  test("switching back to citizen restores the signed-in person and screen", () => {
    const saved = { signedInPersonId: "p-rithy", path: "/dashboard/p-srey" };
    expect(planSwitch("citizen", saved)).toEqual({
      login: { role: "citizen", personId: "p-rithy" },
      href: "/dashboard/p-srey",
    });
  });
  test("citizen with nothing saved goes to sign-in", () => {
    expect(planSwitch("citizen", null)).toEqual({ login: null, href: "/" });
  });
});

describe("saveCitizen / loadCitizen", () => {
  test("round-trips", () => {
    const s = memoryStorage();
    saveCitizen({ signedInPersonId: "PERSON-0001", path: "/alerts/PERSON-0001" }, s);
    expect(loadCitizen(s)).toEqual({ signedInPersonId: "PERSON-0001", path: "/alerts/PERSON-0001" });
  });
  test("junk in storage loads as null", () => {
    const s = memoryStorage();
    s.setItem("camtrace.citizen", "{not json");
    expect(loadCitizen(s)).toBeNull();
    s.setItem("camtrace.citizen", JSON.stringify({ signedInPersonId: 5 }));
    expect(loadCitizen(s)).toBeNull();
  });
  test("a saved path that isn't a citizen screen falls back to that person's home", () => {
    const s = memoryStorage();
    s.setItem("camtrace.citizen", JSON.stringify({ signedInPersonId: "p-srey", path: "https://evil.example" }));
    expect(loadCitizen(s)).toEqual({ signedInPersonId: "p-srey", path: "/dashboard/p-srey" });
  });
});

import { personIdFromPath } from "@/lib/ui/demo-nav";
describe("personIdFromPath", () => {
  test("reads the person from citizen routes only", () => {
    expect(personIdFromPath("/dashboard/PERSON-0001")).toBe("PERSON-0001");
    expect(personIdFromPath("/alerts/p-srey/alert-1")).toBe("p-srey");
    expect(personIdFromPath("/disputes/CASE-1")).toBeNull();
    expect(personIdFromPath("/bank")).toBeNull();
    expect(personIdFromPath("/")).toBeNull();
  });
});
