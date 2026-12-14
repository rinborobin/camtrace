import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { refreshAlerts } from "@/lib/alerts";
import { setClock } from "@/lib/clock";
import { resetMockSource } from "@/lib/source-select";
import { getStore } from "@/lib/store";
import { notify } from "@/lib/telegram";
import type { Alert } from "@/lib/types";

const alert = (level: Alert["level"]): Alert => ({
  id: "al-1",
  personId: "p-dara",
  key: "k",
  rule: "used_after_lost",
  level,
  title: "Wallet X checked your reported-lost ID",
  detail: "Checked on 12 Dec 2026, after you reported this ID lost on 6 Dec 2026.",
  recordRef: { type: "verification", id: "v1" },
  createdAt: "2026-12-13T09:00:00.000Z",
  response: null,
  caseId: null,
});

let calls: { url: string; body: Record<string, unknown> }[] = [];
function stubTelegram(status = 200) {
  calls = [];
  vi.stubGlobal(
    "fetch",
    vi.fn(async (url: string, init?: RequestInit) => {
      calls.push({ url: String(url), body: JSON.parse(String(init?.body ?? "{}")) });
      return new Response(JSON.stringify({ ok: status === 200 }), { status });
    }),
  );
}

beforeEach(() => {
  vi.stubEnv("TELEGRAM_BOT_TOKEN", "123:abc");
  vi.stubEnv("TELEGRAM_DEMO_CHAT_ID", "4242");
});
afterEach(() => {
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
  setClock(null);
});

describe("notify", () => {
  it("sends one message for a high alert", async () => {
    stubTelegram();
    await notify("Dara Sok", alert("high"));
    expect(calls).toHaveLength(1);
    expect(calls[0].url).toBe("https://api.telegram.org/bot123:abc/sendMessage");
    expect(calls[0].body.chat_id).toBe("4242");
    expect(calls[0].body.text).toBe(
      "🔴 Wallet X checked your reported-lost ID\nChecked on 12 Dec 2026, after you reported this ID lost on 6 Dec 2026.\nFor: Dara Sok. Open CamTrace to respond.",
    );
  });

  it("stays quiet for other levels and when not configured", async () => {
    stubTelegram();
    await notify("Dara Sok", alert("confirm"));
    vi.stubEnv("TELEGRAM_BOT_TOKEN", "");
    await notify("Dara Sok", alert("high"));
    expect(calls).toHaveLength(0);
  });

  it("never throws when Telegram fails", async () => {
    stubTelegram(500);
    const spy = vi.spyOn(console, "warn").mockImplementation(() => {});
    await expect(notify("Dara Sok", alert("high"))).resolves.toBeUndefined();
    spy.mockRestore();
  });
});

describe("refreshAlerts sends Telegram for new high alerts only", () => {
  it("notifies once per new high alert, not again on the next refresh", async () => {
    vi.stubEnv("USE_MOCK", "true");
    setClock(() => new Date("2026-12-13T09:00:00Z"));
    resetMockSource();
    await getStore().reset();
    stubTelegram();
    await refreshAlerts("p-dara");
    expect(calls).toHaveLength(2);
    await refreshAlerts("p-dara");
    expect(calls).toHaveLength(2);
  });
});
