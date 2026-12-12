import type { Alert } from "@/lib/types";

const TIMEOUT_MS = 4000;

/**
 * Push a new high alert to Telegram (the demo phone). Quietly does nothing when not configured
 * or for lower levels, and never throws: a failed notification must not break the alert itself.
 */
export async function notify(personName: string, alert: Alert): Promise<void> {
  const token = process.env.TELEGRAM_BOT_TOKEN;
  const chatId = process.env.TELEGRAM_DEMO_CHAT_ID;
  if (alert.level !== "high" || !token || !chatId) return;
  const text = `🔴 ${alert.title}\n${alert.detail}\nFor: ${personName}. Open CamTrace to respond.`;
  try {
    const res = await fetch(`https://api.telegram.org/bot${token}/sendMessage`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ chat_id: chatId, text }),
      signal: AbortSignal.timeout(TIMEOUT_MS),
    });
    if (!res.ok) console.warn(`Telegram sendMessage failed with ${res.status}`);
  } catch {
    console.warn("Telegram could not be reached");
  }
}
