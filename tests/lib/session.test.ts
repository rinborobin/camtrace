import { describe, expect, it } from "vitest";
import { getSession, requireCitizenAccess, sessionCookie } from "@/lib/session";
import { cookieFor } from "../helpers/http";

const req = (cookie?: string) => new Request("http://localhost/x", { headers: cookie ? { cookie } : {} });

describe("session", () => {
  it("round-trips a session through the cookie", async () => {
    const cookie = await cookieFor({ role: "citizen", personId: "p-dara" });
    expect(await getSession(req(cookie))).toEqual({ role: "citizen", personId: "p-dara" });
  });

  it("sets an HttpOnly, SameSite=Lax cookie", async () => {
    const header = await sessionCookie({ role: "nbc" });
    expect(header).toMatch(/HttpOnly/);
    expect(header).toMatch(/SameSite=Lax/);
    expect(header).toMatch(/Path=\//);
  });

  it("returns null with no cookie or a tampered one", async () => {
    expect(await getSession(req())).toBeNull();
    const cookie = await cookieFor({ role: "citizen", personId: "p-dara" });
    expect(await getSession(req(cookie.slice(0, -3) + "abc"))).toBeNull();
  });

  it("lets a citizen see themselves", async () => {
    const cookie = await cookieFor({ role: "citizen", personId: "p-dara" });
    await expect(requireCitizenAccess(req(cookie), "p-dara")).resolves.toMatchObject({ personId: "p-dara" });
  });

  it("lets a guardian see the person they look after", async () => {
    const cookie = await cookieFor({ role: "citizen", personId: "p-rithy" });
    await expect(requireCitizenAccess(req(cookie), "p-srey")).resolves.toMatchObject({ personId: "p-rithy" });
  });

  it("refuses other people (403), banks (403) and anonymous users (401)", async () => {
    const dara = await cookieFor({ role: "citizen", personId: "p-dara" });
    await expect(requireCitizenAccess(req(dara), "p-sokha")).rejects.toMatchObject({ httpStatus: 403 });
    const srey = await cookieFor({ role: "citizen", personId: "p-srey" });
    await expect(requireCitizenAccess(req(srey), "p-rithy")).rejects.toMatchObject({ httpStatus: 403 });
    const bank = await cookieFor({ role: "bank", institution: "Demo Bank" });
    await expect(requireCitizenAccess(req(bank), "p-dara")).rejects.toMatchObject({ httpStatus: 403 });
    await expect(requireCitizenAccess(req(), "p-dara")).rejects.toMatchObject({ httpStatus: 401 });
  });
});
