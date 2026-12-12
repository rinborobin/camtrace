import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { CamdxError, CamdxSource, camdxGet, camdxList, clearCamdxCache, extractItems } from "@/lib/camdx";
import { MockSource } from "@/lib/mock/source";
import { getDataSource } from "@/lib/source-select";

type Call = { url: string; auth: string | null };
let calls: Call[] = [];

function stubFetch(handler: (url: URL) => { status: number; body: unknown }) {
  calls = [];
  vi.stubGlobal(
    "fetch",
    vi.fn(async (input: string | URL, init?: RequestInit) => {
      const url = new URL(String(input));
      calls.push({ url: url.toString(), auth: new Headers(init?.headers).get("authorization") });
      const { status, body } = handler(url);
      return new Response(JSON.stringify(body), { status, headers: { "content-type": "application/json" } });
    }),
  );
}

beforeEach(() => {
  vi.stubEnv("CAMDX_BASE_URL", "https://sandbox.test");
  vi.stubEnv("CAMDX_TOKEN", "camdx_test");
  vi.stubEnv("USE_MOCK", "false");
  clearCamdxCache();
});

afterEach(() => {
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
});

describe("CamDX client", () => {
  it("sends the Bearer token to the right URL", async () => {
    stubFetch(() => ({ status: 200, body: { id: "PERSON-0001" } }));
    await camdxGet("/moi/open-api/v1/people/PERSON-0001");
    expect(calls[0]).toEqual({ url: "https://sandbox.test/moi/open-api/v1/people/PERSON-0001", auth: "Bearer camdx_test" });
  });

  it("returns null on 404 and throws CamdxError on 500", async () => {
    stubFetch((url) => (url.pathname.endsWith("missing") ? { status: 404, body: {} } : { status: 500, body: {} }));
    expect(await camdxGet("/x/missing")).toBeNull();
    await expect(camdxGet("/x/broken")).rejects.toMatchObject({ name: "CamdxError", status: 500, httpStatus: 502 });
  });

  it("never puts the token in an error message", async () => {
    stubFetch(() => ({ status: 401, body: {} }));
    const err = await camdxGet("/x").catch((e: unknown) => e);
    expect(err).toBeInstanceOf(CamdxError);
    expect(String((err as Error).message)).not.toContain("camdx_test");
  });

  it("pages through lists 100 at a time", async () => {
    stubFetch((url) => {
      const offset = Number(url.searchParams.get("offset"));
      const n = offset === 0 ? 100 : 30;
      return { status: 200, body: { items: Array.from({ length: n }, (_, i) => ({ i: offset + i })), total: 130 } };
    });
    const items = await camdxList("/moi/open-api/v1/people");
    expect(items).toHaveLength(130);
    expect(calls.map((c) => new URL(c.url).searchParams.get("offset"))).toEqual(["0", "100"]);
    expect(new URL(calls[0].url).searchParams.get("limit")).toBe("100");
  });

  it("caches identical GETs", async () => {
    stubFetch(() => ({ status: 200, body: { id: "PERSON-0001" } }));
    await camdxGet("/moi/open-api/v1/people/PERSON-0001");
    await camdxGet("/moi/open-api/v1/people/PERSON-0001");
    expect(calls).toHaveLength(1);
  });

  it("extracts items from any list shape", () => {
    expect(extractItems([1])).toEqual([1]);
    expect(extractItems({ items: [1] })).toEqual([1]);
    expect(extractItems({ data: [1] })).toEqual([1]);
    expect(extractItems({ foo: 1 })).toEqual([]);
    expect(extractItems(null)).toEqual([]);
  });
});

describe("CamdxSource field mapping (sandbox shapes)", () => {
  const sandbox: Record<string, unknown> = {
    "/moi/open-api/v1/people/PERSON-0001/identity-documents": {
      items: [{ id: "IDENTITY-DOCUMENT-0001", person_id: "PERSON-0001", document_type: "NATIONAL_ID", document_ref: "DOC-0001", status: "LOST" }],
    },
    "/moi/open-api/v1/people/PERSON-0001/identity-verifications": {
      items: [
        {
          id: "IDENTITY-VERIFICATION-0042",
          person_id: "PERSON-0001",
          identity_document_id: "IDENTITY-DOCUMENT-0001",
          requester_id: "ORGANIZATION-0001",
          check_type: "INFO_FACE",
          checked_at: "2026-12-02T08:52:00+07:00",
          score: 0.99,
          incorrect_fields: [],
          face_moi_score: 0.95,
          face_document_score: 0.92,
        },
      ],
    },
    "/mpwt/open-api/v1/vehicles": { items: [{ id: "VEHICLE-0001", owner_id: "PERSON-0001", plate_number: "1NB-1347", status: "TRANSFER_PENDING" }] },
    "/mlvt/open-api/v1/payment-statuses": {
      items: [{ id: "PAYMENT-STATUS-0001", person_id: "PERSON-0001", program: "NSSF", amount: "10000.00", currency: "KHR", status: "PENDING" }],
    },
    "/moi/open-api/v1/people/PERSON-0001/service-applications": {
      items: [{ id: "SERVICE-APPLICATION-0002", service_id: "SERVICE-DEFINITION-0002", applicant_id: "PERSON-0001", submitted_at: "2026-12-02T09:00:00+07:00", status: "UNDER_REVIEW" }],
    },
    "/moi/open-api/v1/people/PERSON-0055/households": {
      items: [
        {
          household_id: "HOUSEHOLD-0002",
          member_ids: ["PERSON-0055", "PERSON-0001"],
          relationships: [
            { person_id: "PERSON-0055", related_person_id: "PERSON-0001", relationship: "GUARDIAN", authority_status: "VERIFIED" },
            { person_id: "PERSON-0039", related_person_id: "PERSON-0002", relationship: "PARENT", authority_status: "VERIFIED" },
          ],
        },
      ],
    },
  };

  beforeEach(() => stubFetch((url) => ({ status: 200, body: sandbox[url.pathname] ?? { items: [] } })));

  it("maps document_ref to document_number", async () => {
    const [doc] = await new CamdxSource().getDocuments("PERSON-0001");
    expect(doc).toEqual({ id: "IDENTITY-DOCUMENT-0001", person_id: "PERSON-0001", document_type: "NATIONAL_ID", document_number: "DOC-0001", status: "LOST" });
  });

  it("maps identity_document_id and fills a missing liveness_score with null", async () => {
    const [v] = await new CamdxSource().getVerifications("PERSON-0001");
    expect(v.document_id).toBe("IDENTITY-DOCUMENT-0001");
    expect(v.liveness_score).toBeNull();
    expect(v.face_moi_score).toBe(0.95);
  });

  it("filters vehicles by owner and maps owner_id to person_id", async () => {
    const [veh] = await new CamdxSource().getVehicles("PERSON-0001");
    expect(veh.person_id).toBe("PERSON-0001");
    expect(new URL(calls[0].url).searchParams.get("owner_id")).toBe("PERSON-0001");
  });

  it("turns payment amounts into numbers and keeps the currency", async () => {
    const [p] = await new CamdxSource().getPaymentStatuses("PERSON-0001");
    expect(p).toMatchObject({ amount: 10000, currency: "KHR", status: "PENDING" });
  });

  it("maps applicant_id to person_id", async () => {
    const [a] = await new CamdxSource().getApplications("PERSON-0001");
    expect(a.person_id).toBe("PERSON-0001");
  });

  it("flattens households to the person's own relationships", async () => {
    const rels = await new CamdxSource().getHouseholdRelationships("PERSON-0055");
    expect(rels).toEqual([{ person_id: "PERSON-0055", related_person_id: "PERSON-0001", type: "GUARDIAN", authority_status: "VERIFIED" }]);
  });
});

describe("getDataSource", () => {
  it("uses mock data for seeded p- people and CamDX for sandbox PERSON- IDs", () => {
    expect(getDataSource("p-dara")).toBeInstanceOf(MockSource);
    expect(getDataSource("PERSON-0001")).toBeInstanceOf(CamdxSource);
  });

  it("uses mock data for everything when USE_MOCK=true or CamDX isn't configured", () => {
    vi.stubEnv("USE_MOCK", "true");
    expect(getDataSource("PERSON-0001")).toBeInstanceOf(MockSource);
    vi.stubEnv("USE_MOCK", "false");
    vi.stubEnv("CAMDX_TOKEN", "");
    expect(getDataSource("PERSON-0001")).toBeInstanceOf(MockSource);
  });

  it("never sends malformed IDs to CamDX", () => {
    expect(getDataSource("../../etc")).toBeInstanceOf(MockSource);
  });
});
