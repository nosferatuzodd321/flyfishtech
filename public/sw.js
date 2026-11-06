// Tradestokes Service Worker — handles push notifications

self.addEventListener("install", () => {
  self.skipWaiting();
});

self.addEventListener("activate", (event) => {
  event.waitUntil(self.clients.claim());
});

self.addEventListener("push", (event) => {
  let data = {};
  try {
    data = event.data ? event.data.json() : {};
  } catch {
    data = { title: "Tradestokes", body: event.data ? event.data.text() : "" };
  }

  const title = data.title ?? "Tradestokes";
  const options = {
    body: data.body ?? "",
    icon: "/brand-mark.svg",
    badge: "/brand-mark.svg",
    tag: data.tag ?? "tradestokes",
    renotify: true,
    data: { url: data.url ?? "/home" },
    actions: data.actions ?? [],
  };

  event.waitUntil(self.registration.showNotification(title, options));
});

self.addEventListener("notificationclick", (event) => {
  event.notification.close();
  const url = event.notification.data?.url ?? "/home";
  event.waitUntil(
    self.clients
      .matchAll({ type: "window", includeUncontrolled: true })
      .then((windowClients) => {
        // Focus an existing window pointing to the same URL if possible
        for (const client of windowClients) {
          if (client.url === url && "focus" in client) {
            return client.focus();
          }
        }
        // Otherwise open a new window
        if (self.clients.openWindow) {
          return self.clients.openWindow(url);
        }
      })
  );
});
