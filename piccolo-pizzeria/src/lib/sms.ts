import "server-only";
import type { OrderRecord } from "@/lib/types";

/**
 * Minimal transactional SMS abstraction over the Twilio REST API — no SDK
 * dependency, just a fetch call, mirroring lib/email.ts's own shape.
 * No-ops (with a console notice) when the Twilio env vars aren't set, so
 * the rest of the app — including the "Mark Ready" flow that calls this —
 * works exactly as before with nothing configured. Set these three in
 * Vercel once a Twilio account exists:
 *   TWILIO_ACCOUNT_SID, TWILIO_AUTH_TOKEN, TWILIO_FROM_NUMBER
 */
export interface SendSmsResult {
  ok: boolean;
  error?: string;
}

export async function sendSms(input: { to: string; body: string }): Promise<SendSmsResult> {
  const accountSid = process.env.TWILIO_ACCOUNT_SID;
  const authToken = process.env.TWILIO_AUTH_TOKEN;
  const from = process.env.TWILIO_FROM_NUMBER;

  if (!accountSid || !authToken || !from) {
    console.info(`[sms:skipped, Twilio not configured] to=${input.to}`);
    return { ok: false, error: "not_configured" };
  }

  let to: string;
  try {
    to = toE164UK(input.to);
  } catch (err) {
    console.error("[sms:error] could not normalise phone number", err);
    return { ok: false, error: "invalid_phone_number" };
  }

  try {
    const res = await fetch(`https://api.twilio.com/2010-04-01/Accounts/${accountSid}/Messages.json`, {
      method: "POST",
      headers: {
        Authorization: `Basic ${Buffer.from(`${accountSid}:${authToken}`).toString("base64")}`,
        "Content-Type": "application/x-www-form-urlencoded",
      },
      body: new URLSearchParams({ To: to, From: from, Body: input.body }),
    });
    if (!res.ok) {
      const text = await res.text();
      console.error(`[sms:failed] ${res.status} ${text}`);
      return { ok: false, error: `twilio_${res.status}` };
    }
    return { ok: true };
  } catch (err) {
    console.error("[sms:error]", err);
    return { ok: false, error: err instanceof Error ? err.message : "unknown" };
  }
}

/**
 * Twilio requires E.164 (e.g. "+447123456789"). Customers type their number
 * however feels natural on a phone keypad — spaces, a leading 0, sometimes
 * already a +44 — so this normalises the common UK shapes rather than
 * rejecting anything that isn't already E.164. Exported for testing.
 */
export function toE164UK(raw: string): string {
  const digits = raw.replace(/[^\d+]/g, "");
  if (digits.startsWith("+")) return digits;
  if (digits.startsWith("0")) return `+44${digits.slice(1)}`;
  if (digits.startsWith("44")) return `+${digits}`;
  throw new Error(`Cannot normalise phone number to E.164: "${raw}"`);
}

/**
 * Sent once, on the genuine transition into "ready" — see updateOrderStatus()
 * for the dedup against retries/duplicate clicks, the same atomic claim the
 * ready email already relies on. A failure here is reported back to the
 * caller to record on the order (ready_sms_status/ready_sms_error) but must
 * never block or roll back the status change itself.
 */
export async function sendOrderReadySms(order: OrderRecord): Promise<SendSmsResult> {
  return sendSms({
    to: order.customer.phone,
    body: `Your Piccolo Pizzeria order is ready! Your freshly made pizza is waiting for collection from our trailer outside the Elm Tree Social Club. Thank you!`,
  });
}
