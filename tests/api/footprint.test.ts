import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import * as login from "@/app/api/auth/login/route";
import * as logout from "@/app/api/auth/logout/route";
import * as me from "@/app/api/auth/me/route";
import * as demoPeople from "@/app/api/demo-people/route";
import * as footprint from "@/app/api/footprint/[personId]/route";
import * as household from "@/app/api/people/[personId]/household/route";
import { CamdxError } from "@/lib/camdx";
import * as select from "@/lib/source-select";
import { getStore } from "@/lib/store";
import { citizen, ctx, get, post } from "../helpers/http";

beforeEach(async () => {
  select.resetMockSource();
  await getStore().reset();
});
afterEach(() => vi.restoreAllMocks());

describe("auth routes", () => {
  it("logs in a demo citizen and sets the session cookie", async () => {
    const res = await login.POST(post("/api/auth/login", { role: "citizen", personId: "p-dara" }));
    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({ role: "citizen", personId: "p-dara" });
    expect(res.headers.get("set-cookie")).toMatch(/^camtrace_session=.+HttpOnly/);
  });

  it("refuses a citizen who isn't a demo person", async () => {
    const res = await login.POST(post("/api/auth/login", { role: "citizen", personId: "PERSON-0099" }));
    expect(res.status).toBe(404);
  });

  it("me returns the session, or 401 when logged out", async () => {
    expect(await (await me.GET(get("/api/auth/me", await citizen("p-dara")))).json()).toEqual({ role: "citizen", personId: "p-dara" });
    expect((await me.GET(get("/api/auth/me"))).status).toBe(401);
  });

  it("logout clears the cookie", async () => {
    const res = await logout.POST(post("/api/auth/logout", {}));
    expect(res.headers.get("set-cookie")).toMatch(/camtrace_session=;.*Max-Age=0/);
  });

  it("lists demo people", async () => {
    const people = await (await demoPeople.GET(get("/api/demo-people"))).json();
    expect(people.map((p: { personId: string }) => p.personId)).toEqual(expect.arrayContaining(["p-srey", "p-rithy"]));
  });
});

describe("GET /api/footprint/:personId", () => {
  it("returns the footprint to its owner", async () => {
    const res = await footprint.GET(get("/api/footprint/p-dara", await citizen("p-dara")), ctx({ personId: "p-dara" }));
    expect(res.status).toBe(200);
    const body = await res.json();
    expect(Object.keys(body)).toEqual(
      expect.arrayContaining(["person", "documents", "checks", "lostReports", "businesses", "vehicles", "employment", "payments", "applications"]),
    );
    expect(body.checks[0].requesterName).toBe("Wallet X");
  });

  it("401 without a session, 403 for someone else's footprint", async () => {
    expect((await footprint.GET(get("/api/footprint/p-dara"), ctx({ personId: "p-dara" }))).status).toBe(401);
    expect((await footprint.GET(get("/api/footprint/p-sokha", await citizen("p-dara")), ctx({ personId: "p-sokha" }))).status).toBe(403);
  });

  it("lets a guardian open the footprint of the person they look after", async () => {
    const res = await footprint.GET(get("/api/footprint/p-srey", await citizen("p-rithy")), ctx({ personId: "p-srey" }));
    expect(res.status).toBe(200);
    expect((await res.json()).businesses[0].tax).toBeNull();
  });

  it("404 for an unknown person (seen by themselves)", async () => {
    const res = await footprint.GET(get("/api/footprint/nope", await citizen("nope")), ctx({ personId: "nope" }));
    expect(res.status).toBe(404);
  });

  it("502 with { error } when CamDX fails", async () => {
    vi.spyOn(select, "getDataSource").mockReturnValue({
      getPerson: async () => {
        throw new CamdxError(500, "CamDX returned 500");
      },
    } as never);
    const res = await footprint.GET(get("/api/footprint/p-dara", await citizen("p-dara")), ctx({ personId: "p-dara" }));
    expect(res.status).toBe(502);
    expect(await res.json()).toHaveProperty("error");
  });
});

describe("GET /api/people/:personId/household", () => {
  it("lists the people a guardian can watch", async () => {
    const res = await household.GET(get("/api/people/p-rithy/household", await citizen("p-rithy")), ctx({ personId: "p-rithy" }));
    expect(await res.json()).toEqual([{ personId: "p-srey", name: "Srey Mao", type: "GUARDIAN", authorityStatus: "ACTIVE" }]);
  });

  it("lists each person once even with several relationships to them", async () => {
    vi.spyOn(select, "getDataSource").mockReturnValue({
      getHouseholdRelationships: async () => [
        { person_id: "p-rithy", related_person_id: "p-srey", type: "GUARDIAN", authority_status: "VERIFIED" },
        { person_id: "p-rithy", related_person_id: "p-srey", type: "PARENT", authority_status: "VERIFIED" },
      ],
      getPerson: async () => ({ id: "p-srey", full_name: "Srey Mao", full_name_kh: "", dob: "", identity_status: "" }),
    } as never);
    const res = await household.GET(get("/api/people/p-rithy/household", await citizen("p-rithy")), ctx({ personId: "p-rithy" }));
    const body = await res.json();
    expect(body).toHaveLength(1);
    expect(body[0]).toMatchObject({ personId: "p-srey", type: "GUARDIAN" });
  });

  it("only for yourself", async () => {
    const res = await household.GET(get("/api/people/p-rithy/household", await citizen("p-srey")), ctx({ personId: "p-rithy" }));
    expect(res.status).toBe(403);
  });
});
