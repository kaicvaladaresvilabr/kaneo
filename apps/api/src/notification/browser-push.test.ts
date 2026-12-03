import { describe, expect, it, vi } from "vite-plus/test";
import { WebPushError } from "web-push";
import {
  isExpiredPushSubscription,
  parsePushSubscription,
  pushToSubscriptions,
} from "./browser-push";
import { readVapidConfig } from "./vapid";

describe("readVapidConfig", () => {
  it("stays off until the three values are set", () => {
    vi.stubEnv("VAPID_PUBLIC_KEY", "");
    vi.stubEnv("VAPID_PRIVATE_KEY", "");
    vi.stubEnv("VAPID_SUBJECT", "");
    expect(readVapidConfig()).toBeNull();
  });

  it("rejects a subject that is not a mailto or https URL", () => {
    vi.stubEnv("VAPID_PUBLIC_KEY", "public");
    vi.stubEnv("VAPID_PRIVATE_KEY", "private");
    vi.stubEnv("VAPID_SUBJECT", "kaneo");
    expect(readVapidConfig()).toBeNull();
  });

  it("returns the keys when browser alerts are configured", () => {
    vi.stubEnv("VAPID_PUBLIC_KEY", "public");
    vi.stubEnv("VAPID_PRIVATE_KEY", "private");
    vi.stubEnv("VAPID_SUBJECT", "mailto:admin@example.com");
    expect(readVapidConfig()).toEqual({
      publicKey: "public",
      privateKey: "private",
      subject: "mailto:admin@example.com",
    });
  });
});

describe("parsePushSubscription", () => {
  const keys = { p256dh: "key", auth: "auth" };

  it("accepts an https endpoint", () => {
    expect(
      parsePushSubscription({
        endpoint: "https://push.example.com/send/abc",
        keys,
      }),
    ).toEqual({
      endpoint: "https://push.example.com/send/abc",
      p256dh: "key",
      auth: "auth",
    });
  });

  it("rejects an address that is not https", () => {
    expect(() =>
      parsePushSubscription({
        endpoint: "http://push.example.com/send/abc",
        keys,
      }),
    ).toThrow(/https/);
  });
});

describe("pushToSubscriptions", () => {
  const subscription = {
    id: "sub-1",
    endpoint: "https://push.example.com/send/abc",
    p256dh: "key",
    auth: "auth",
  };
  const payload = {
    title: "New task",
    body: "Paint the door",
    url: "/dashboard",
  };

  it("removes a subscription the push service has forgotten", async () => {
    const remove = vi.fn(async () => undefined);
    await pushToSubscriptions(
      [subscription],
      payload,
      async () => {
        throw new WebPushError("gone", 410, {}, "", subscription.endpoint);
      },
      remove,
    );
    expect(remove).toHaveBeenCalledWith("sub-1");
  });

  it("keeps the subscription when sending fails for another reason", async () => {
    const remove = vi.fn(async () => undefined);
    await pushToSubscriptions(
      [subscription],
      payload,
      async () => {
        throw new Error("timeout");
      },
      remove,
    );
    expect(remove).not.toHaveBeenCalled();
    expect(isExpiredPushSubscription(new Error("timeout"))).toBe(false);
  });
});
