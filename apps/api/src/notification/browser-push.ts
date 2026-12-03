import { and, eq } from "drizzle-orm";
import { sendNotification, setVapidDetails, WebPushError } from "web-push";
import db from "../database";
import {
  browserPushSubscriptionTable,
  notificationTable,
  userTable,
} from "../database/schema";
import { ApiError } from "../errors/api-error";
import { browserPushMessage } from "../notification-preferences/delivery";
import { readVapidConfig, type VapidConfig } from "./vapid";

const ENDPOINT_MAX = 2000;
const KEY_MAX = 200;

export type PushSubscriptionRecord = {
  id: string;
  endpoint: string;
  p256dh: string;
  auth: string;
};

export type PushPayload = {
  title: string;
  body: string;
  url: string;
};

export function isExpiredPushSubscription(error: unknown) {
  return (
    error instanceof WebPushError &&
    (error.statusCode === 404 || error.statusCode === 410)
  );
}

export function parsePushSubscription(input: {
  endpoint: string;
  keys: { p256dh: string; auth: string };
}) {
  let url: URL;
  try {
    url = new URL(input.endpoint);
  } catch {
    throw new ApiError(400, {
      message: "The push endpoint must be an https URL",
      code: "INVALID_PUSH_SUBSCRIPTION",
    });
  }
  if (url.protocol !== "https:" || input.endpoint.length > ENDPOINT_MAX) {
    throw new ApiError(400, {
      message: "The push endpoint must be an https URL",
      code: "INVALID_PUSH_SUBSCRIPTION",
    });
  }
  if (
    input.keys.p256dh.length === 0 ||
    input.keys.p256dh.length > KEY_MAX ||
    input.keys.auth.length === 0 ||
    input.keys.auth.length > KEY_MAX
  ) {
    throw new ApiError(400, {
      message: "The push subscription keys are invalid",
      code: "INVALID_PUSH_SUBSCRIPTION",
    });
  }
  return {
    endpoint: input.endpoint,
    p256dh: input.keys.p256dh,
    auth: input.keys.auth,
  };
}

export async function pushToSubscriptions(
  subscriptions: PushSubscriptionRecord[],
  payload: PushPayload,
  send: (
    subscription: PushSubscriptionRecord,
    payload: PushPayload,
  ) => Promise<void>,
  remove: (id: string) => Promise<void>,
) {
  for (const subscription of subscriptions) {
    try {
      await send(subscription, payload);
    } catch (error) {
      if (isExpiredPushSubscription(error)) {
        await remove(subscription.id);
        continue;
      }
      console.error("Browser push failed", {
        subscriptionId: subscription.id,
        error: error instanceof Error ? error.message : "unknown",
      });
    }
  }
}

async function sendWebPush(
  vapid: VapidConfig,
  subscription: PushSubscriptionRecord,
  payload: PushPayload,
) {
  setVapidDetails(vapid.subject, vapid.publicKey, vapid.privateKey);
  await sendNotification(
    {
      endpoint: subscription.endpoint,
      keys: { p256dh: subscription.p256dh, auth: subscription.auth },
    },
    JSON.stringify(payload),
  );
}

export async function saveBrowserPushSubscription(
  userId: string,
  input: { endpoint: string; keys: { p256dh: string; auth: string } },
) {
  if (!readVapidConfig()) {
    throw new ApiError(503, {
      message: "Browser alerts are not configured",
      code: "BROWSER_PUSH_UNAVAILABLE",
    });
  }
  const subscription = parsePushSubscription(input);
  await db
    .insert(browserPushSubscriptionTable)
    .values({ userId, ...subscription })
    .onConflictDoUpdate({
      target: browserPushSubscriptionTable.endpoint,
      set: {
        userId,
        p256dh: subscription.p256dh,
        auth: subscription.auth,
        updatedAt: new Date(),
      },
    });
}

export async function deleteBrowserPushSubscription(
  userId: string,
  endpoint: string,
) {
  await db
    .delete(browserPushSubscriptionTable)
    .where(
      and(
        eq(browserPushSubscriptionTable.userId, userId),
        eq(browserPushSubscriptionTable.endpoint, endpoint),
      ),
    );
}

export function browserPushPublicKey() {
  return readVapidConfig()?.publicKey ?? null;
}

export async function deliverBrowserPush(notificationId: string) {
  const vapid = readVapidConfig();
  if (!vapid) return;

  const [notification] = await db
    .select()
    .from(notificationTable)
    .where(eq(notificationTable.id, notificationId))
    .limit(1);
  if (!notification) return;

  const subscriptions = await db
    .select({
      id: browserPushSubscriptionTable.id,
      endpoint: browserPushSubscriptionTable.endpoint,
      p256dh: browserPushSubscriptionTable.p256dh,
      auth: browserPushSubscriptionTable.auth,
    })
    .from(browserPushSubscriptionTable)
    .where(eq(browserPushSubscriptionTable.userId, notification.userId));
  if (subscriptions.length === 0) return;

  const [user] = await db
    .select({ locale: userTable.locale })
    .from(userTable)
    .where(eq(userTable.id, notification.userId))
    .limit(1);

  const payload = await browserPushMessage(notification, user?.locale ?? null);
  await pushToSubscriptions(
    subscriptions,
    payload,
    (subscription, message) => sendWebPush(vapid, subscription, message),
    async (id) => {
      await db
        .delete(browserPushSubscriptionTable)
        .where(eq(browserPushSubscriptionTable.id, id));
    },
  );
}
