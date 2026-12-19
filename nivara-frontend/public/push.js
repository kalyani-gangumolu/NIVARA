self.addEventListener("push", event => {
  event.waitUntil(self.registration.showNotification("NIVARA", {
    body: "Open the app to check for updates.",
    tag: "nivara-update",
  }));
});
self.addEventListener("notificationclick", event => {
  event.notification.close();
  event.waitUntil(self.clients.openWindow(self.registration.scope));
});
