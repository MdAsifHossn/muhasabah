import { prisma } from "@/lib/prisma";

/**
 * Push to the Android app (Firebase Cloud Messaging). Credentials come from the server env var FIREBASE_SERVICE_ACCOUNT
 * (the whole service-account JSON). Without it every function here quietly does nothing, so the site never breaks.
 * The app shows prayer / forbidden-time / sehri-iftar reminders itself — they are NOT sent from here.
 */
export type FcmKind = "MESSAGE" | "NOTICE" | "REVIEW" | "SUBMIT" | "GROUP" | "STREAK";
export type FcmPayload = { title: string; body: string; url: string; kind: FcmKind };

type Messaging = import("firebase-admin/messaging").Messaging;
let messaging: Messaging | null | undefined;

async function getMessaging(): Promise<Messaging | null> {
  if (messaging !== undefined) return messaging;
  const raw = process.env.FIREBASE_SERVICE_ACCOUNT;
  if (!raw) return (messaging = null);
  try {
    const { cert, getApps, initializeApp } = await import("firebase-admin/app");
    const { getMessaging: messagingOf } = await import("firebase-admin/messaging");
    const app = getApps()[0] ?? initializeApp({ credential: cert(JSON.parse(raw)) });
    messaging = messagingOf(app);
  } catch {
    // Never log the value; a malformed env var simply disables app push.
    console.error("FIREBASE_SERVICE_ACCOUNT is not valid JSON / credentials");
    messaging = null;
  }
  return messaging;
}

export async function fcmConfigured() {
  return (await getMessaging()) !== null;
}

const DEAD_TOKEN_CODES = new Set(["messaging/registration-token-not-registered", "messaging/invalid-registration-token", "messaging/invalid-argument"]);

export type FcmSendResult = { devices: number; delivered: number };

/** Sends to a list of device tokens; tokens Firebase reports as gone are deleted. */
export async function sendToTokens(tokens: string[], payload: FcmPayload): Promise<FcmSendResult> {
  const result: FcmSendResult = { devices: tokens.length, delivered: 0 };
  const client = tokens.length ? await getMessaging() : null;
  if (!client) return result;
  for (let start = 0; start < tokens.length; start += 500) {
    const chunk = tokens.slice(start, start + 500);
    try {
      const response = await client.sendEachForMulticast({
        tokens: chunk,
        notification: { title: payload.title, body: payload.body },
        data: { url: payload.url, title: payload.title, body: payload.body, kind: payload.kind },
        android: { priority: "high", notification: { channelId: "general" } },
      });
      result.delivered += response.successCount;
      const dead = chunk.filter((_, index) => {
        const error = response.responses[index]?.error;
        return error && DEAD_TOKEN_CODES.has(error.code);
      });
      if (dead.length) await prisma.fcmToken.deleteMany({ where: { token: { in: dead } } });
    } catch (error) {
      console.error("fcm send failed", error instanceof Error ? error.message : "unknown");
    }
  }
  return result;
}

/** Bell-style pushes (message, notice, review, submit, group, streak) to every app device of these users. */
export async function fcmToUsers(userIds: string[], payload: FcmPayload) {
  if (!userIds.length || !(await fcmConfigured())) return;
  try {
    const rows = await prisma.fcmToken.findMany({ where: { userId: { in: userIds } }, select: { token: true } });
    await sendToTokens(rows.map((row) => row.token), payload);
  } catch (error) {
    console.error("fcmToUsers failed", error instanceof Error ? error.message : "unknown");
  }
}
