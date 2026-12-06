/* Muhasabah: retired service worker.
 *
 * The website is no longer a PWA. Phones that still run the old worker fetch this file, which immediately deletes
 * every cache it created, unregisters itself and reloads open tabs so nothing stale stays behind.
 */
self.addEventListener("install", () => self.skipWaiting());

self.addEventListener("activate", (event) => {
  event.waitUntil(
    (async () => {
      try {
        for (const name of await caches.keys()) {
          if (name.startsWith("muhasabah-")) await caches.delete(name);
        }
      } catch (_) {
        /* ignore */
      }
      try {
        await self.registration.unregister();
        const clients = await self.clients.matchAll({ type: "window" });
        clients.forEach((client) => client.navigate(client.url));
      } catch (_) {
        /* ignore */
      }
    })(),
  );
});
