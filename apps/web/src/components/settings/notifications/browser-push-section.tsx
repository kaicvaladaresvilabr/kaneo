import { useQuery } from "@tanstack/react-query";
import { BellRingIcon } from "lucide-react";
import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { SettingsCard } from "@/components/settings/settings-card";
import { SettingsRow } from "@/components/settings/settings-row";
import { SettingsSection } from "@/components/settings/settings-section";
import { StatusBadge } from "@/components/settings/status-badge";
import { Button } from "@/components/ui/button";
import {
  deleteBrowserPushSubscription,
  getBrowserPushConfig,
  saveBrowserPushSubscription,
} from "@/fetchers/notification/browser-push";
import { toast } from "@/lib/toast";

function urlBase64ToUint8Array(value: string) {
  const padding = "=".repeat((4 - (value.length % 4)) % 4);
  const base64 = (value + padding).replace(/-/g, "+").replace(/_/g, "/");
  const raw = atob(base64);
  const output = new Uint8Array(raw.length);
  for (let index = 0; index < raw.length; index += 1) {
    output[index] = raw.charCodeAt(index);
  }
  return output;
}

function browserPushSupported() {
  return (
    "serviceWorker" in navigator &&
    "PushManager" in window &&
    "Notification" in window
  );
}

async function activeRegistration() {
  const registration = await navigator.serviceWorker.register("/sw.js");
  if (registration.active) return registration;
  const worker = registration.installing ?? registration.waiting;
  if (!worker) return navigator.serviceWorker.ready;
  await new Promise<void>((resolve, reject) => {
    const onChange = () => {
      if (worker.state === "activated") {
        worker.removeEventListener("statechange", onChange);
        resolve();
      } else if (worker.state === "redundant") {
        worker.removeEventListener("statechange", onChange);
        reject(new Error("The service worker failed to start"));
      }
    };
    worker.addEventListener("statechange", onChange);
    onChange();
  });
  return navigator.serviceWorker.ready;
}

async function currentSubscription() {
  const registration = await navigator.serviceWorker.getRegistration("/sw.js");
  return registration?.pushManager.getSubscription() ?? null;
}

export function BrowserPushSection() {
  const { t } = useTranslation();
  const config = useQuery({
    queryKey: ["browser-push-config"],
    queryFn: getBrowserPushConfig,
  });
  const [active, setActive] = useState(false);
  const [permission, setPermission] = useState<
    NotificationPermission | "unknown"
  >("unknown");
  const [pending, setPending] = useState(false);
  const publicKey = config.data?.publicKey ?? null;

  useEffect(() => {
    if (!browserPushSupported()) return;
    setPermission(Notification.permission);
    void currentSubscription().then((subscription) => {
      setActive(Boolean(subscription));
    });
  }, []);

  useEffect(() => {
    if (!publicKey || !browserPushSupported()) return;
    void (async () => {
      const subscription = await currentSubscription();
      if (!subscription) return;
      const json = subscription.toJSON();
      if (!json.endpoint || !json.keys?.p256dh || !json.keys.auth) return;
      await saveBrowserPushSubscription({
        endpoint: json.endpoint,
        keys: { p256dh: json.keys.p256dh, auth: json.keys.auth },
      }).catch(() => undefined);
      setActive(true);
    })();
  }, [publicKey]);

  const enable = async () => {
    if (!publicKey || !browserPushSupported()) return;
    setPending(true);
    try {
      const result = await Notification.requestPermission();
      setPermission(result);
      if (result !== "granted") return;
      const registration = await activeRegistration();
      const existing = await registration.pushManager.getSubscription();
      const subscription =
        existing ??
        (await registration.pushManager.subscribe({
          userVisibleOnly: true,
          applicationServerKey: urlBase64ToUint8Array(publicKey),
        }));
      const json = subscription.toJSON();
      if (!json.endpoint || !json.keys?.p256dh || !json.keys.auth) {
        throw new Error("The browser did not return a subscription");
      }
      await saveBrowserPushSubscription({
        endpoint: json.endpoint,
        keys: { p256dh: json.keys.p256dh, auth: json.keys.auth },
      });
      setActive(true);
      toast.success(t("settings:notificationsPage.browserPushSaved"));
    } catch (error) {
      toast.error(
        error instanceof Error
          ? error.message
          : t("settings:notificationsPage.browserPushError"),
      );
    } finally {
      setPending(false);
    }
  };

  const disable = async () => {
    setPending(true);
    try {
      const subscription = await currentSubscription();
      if (subscription) {
        await deleteBrowserPushSubscription({
          endpoint: subscription.endpoint,
        });
        await subscription.unsubscribe();
      }
      setActive(false);
      toast.success(t("settings:notificationsPage.browserPushRemoved"));
    } catch (error) {
      toast.error(
        error instanceof Error
          ? error.message
          : t("settings:notificationsPage.browserPushError"),
      );
    } finally {
      setPending(false);
    }
  };

  const supported = browserPushSupported();
  const description = !supported
    ? t("settings:notificationsPage.browserPushUnsupported")
    : !publicKey && !config.isLoading
      ? t("settings:notificationsPage.browserPushUnavailable")
      : permission === "denied"
        ? t("settings:notificationsPage.browserPushDenied")
        : t("settings:notificationsPage.browserPushDescription");

  return (
    <SettingsSection title={t("settings:notificationsPage.browserPushTitle")}>
      <SettingsCard>
        <SettingsRow
          icon={<BellRingIcon />}
          title={t("settings:notificationsPage.browserPushTitle")}
          description={description}
          badge={
            active ? (
              <StatusBadge tone="success">
                {t("settings:notificationsPage.browserPushOn")}
              </StatusBadge>
            ) : null
          }
        >
          {active ? (
            <Button
              type="button"
              size="sm"
              variant="outline"
              disabled={pending}
              onClick={disable}
            >
              {t("settings:notificationsPage.browserPushDisable")}
            </Button>
          ) : (
            <Button
              type="button"
              size="sm"
              disabled={
                pending ||
                !supported ||
                !publicKey ||
                permission === "denied" ||
                config.isLoading
              }
              onClick={enable}
            >
              {t("settings:notificationsPage.browserPushEnable")}
            </Button>
          )}
        </SettingsRow>
      </SettingsCard>
    </SettingsSection>
  );
}
