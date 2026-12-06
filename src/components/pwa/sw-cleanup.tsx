"use client";

import { useEffect } from "react";

/**
 * The website is no longer a PWA (the Android app replaces it). Phones that installed the old service worker are
 * cleaned up here: unregister it and drop its caches, once per page load. /sw.js is also a self-removing worker, so
 * browsers that fetch the new file clean themselves even before this runs.
 */
export function SwCleanup() {
  useEffect(() => {
    if (typeof navigator === "undefined" || !("serviceWorker" in navigator)) return;
    void navigator.serviceWorker
      .getRegistrations()
      .then(async (registrations) => {
        if (!registrations.length) return;
        await Promise.all(registrations.map((registration) => registration.unregister()));
        if (typeof caches !== "undefined") {
          for (const name of await caches.keys()) if (name.startsWith("muhasabah-")) await caches.delete(name);
        }
      })
      .catch(() => {});
  }, []);
  return null;
}
