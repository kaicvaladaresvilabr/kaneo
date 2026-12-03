function notificationTarget(raw) {
  const fallback = new URL("/dashboard", self.location.origin).href;
  if (typeof raw !== "string" || raw.length === 0) return fallback;
  try {
    const url = new URL(raw, self.location.origin);
    if (url.origin !== self.location.origin) return fallback;
    return url.href;
  } catch {
    return fallback;
  }
}

self.addEventListener("push", (event) => {
  let payload = {};
  try {
    payload = event.data ? event.data.json() : {};
  } catch {
    payload = {};
  }
  const title =
    typeof payload.title === "string" && payload.title
      ? payload.title
      : "Kaneo";
  const body = typeof payload.body === "string" ? payload.body : "";
  const url = notificationTarget(payload.url);
  event.waitUntil(
    self.registration.showNotification(title, {
      body,
      icon: "/favicon.svg",
      data: { url },
    }),
  );
});

self.addEventListener("notificationclick", (event) => {
  event.notification.close();
  const url = notificationTarget(event.notification.data?.url);
  event.waitUntil(
    self.clients
      .matchAll({ type: "window", includeUncontrolled: true })
      .then((windows) => {
        for (const windowClient of windows) {
          if (windowClient.url === url && "focus" in windowClient) {
            return windowClient.focus();
          }
        }
        if (self.clients.openWindow) return self.clients.openWindow(url);
      }),
  );
});
