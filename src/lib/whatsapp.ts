import "server-only";
import { repo } from "./repo";
import type { SettingsView } from "./types";

export async function sendWhatsApp(
  settings: SettingsView,
  phone: string,
  body: string,
): Promise<{ ok: boolean; id?: string; error?: string }> {
  const provider = (settings.provider || "demo").toLowerCase();
  const digits = phone.replace(/[^\d]/g, "");
  try {
    if (provider === "cloud" && settings.waToken && settings.waPhoneId) {
      const res = await fetch(`https://graph.facebook.com/v21.0/${settings.waPhoneId}/messages`, {
        method: "POST",
        headers: { Authorization: `Bearer ${settings.waToken}`, "Content-Type": "application/json" },
        body: JSON.stringify({
          messaging_product: "whatsapp",
          to: digits,
          type: "text",
          text: { body },
        }),
      });
      const json = await res.json();
      if (!res.ok) return { ok: false, error: json?.error?.message || `HTTP ${res.status}` };
      return { ok: true, id: json?.messages?.[0]?.id };
    }

    if (provider === "twilio" && settings.twilioSid && settings.twilioToken) {
      const params = new URLSearchParams({
        To: `whatsapp:+${digits}`,
        From: `whatsapp:${settings.phone}`,
        Body: body,
      });
      const res = await fetch(`https://api.twilio.com/2010-04-01/Accounts/${settings.twilioSid}/Messages.json`, {
        method: "POST",
        headers: {
          Authorization: `Basic ${Buffer.from(`${settings.twilioSid}:${settings.twilioToken}`).toString("base64")}`,
          "Content-Type": "application/x-www-form-urlencoded",
        },
        body: params,
      });
      const json = await res.json();
      if (!res.ok) return { ok: false, error: json?.message || `HTTP ${res.status}` };
      return { ok: true, id: json?.sid };
    }

    if (provider === "ultramsg" && settings.ultramsgInstance && settings.ultramsgToken) {
      const res = await fetch(`https://api.ultramsg.com/${settings.ultramsgInstance}/messages/chat`, {
        method: "POST",
        headers: { "Content-Type": "application/x-www-form-urlencoded" },
        body: new URLSearchParams({
          token: settings.ultramsgToken,
          to: `+${digits}`,
          body,
        }),
      });
      const json = await res.json();
      if (!res.ok || json?.error) return { ok: false, error: json?.error?.message || json?.error || `HTTP ${res.status}` };
      return { ok: true, id: String(json?.id ?? "") };
    }

    // Demo mode: no network call.
    return { ok: true, id: `demo-${Date.now()}` };
  } catch (error) {
    return { ok: false, error: error instanceof Error ? error.message : "Network error" };
  }
}

/**
 * Send queued Cloud API messages for a campaign.
 * Processes a small batch per call to stay within server time limits.
 * A delay between messages protects the clinic number from rate limits.
 */
export async function processCampaignQueue(campaignId: string, limit = 10) {
  const data = await repo.getCampaign(campaignId);
  if (!data) return { processed: 0, sent: 0, failed: 0 };
  if (data.campaign.channel !== "CLOUD") return { processed: 0, sent: 0, failed: 0 };
  const settings = await repo.getSettings();
  const queued = await repo.getQueuedMessages(campaignId, limit);
  let sent = 0;
  let failed = 0;
  const delay = Math.min(Math.max(settings.rateLimitSeconds || 8, 1), 5) * 1000;
  for (const message of queued) {
    const result = await sendWhatsApp(settings, message.phone, message.body);
    if (result.ok) {
      sent += 1;
      if (result.id) await repo.setProviderMessageId(message.id, result.id);
      await repo.markMessage(message.id, "SENT");
    } else {
      failed += 1;
      await repo.markMessage(message.id, "FAILED", result.error || "Send failed");
    }
    await new Promise((resolve) => setTimeout(resolve, delay));
  }
  return { processed: queued.length, sent, failed };
}
