"use client";

import { useEffect, useSyncExternalStore, type ReactNode } from "react";

import { DEFAULT_DARK, THEME_IDS, THEME_STORAGE_KEY, themeMode } from "@/lib/themes";

/**
 * Ustadhji sets the site's theme (server-rendered on <html data-theme>). Any visitor may pick a different one for
 * THEIR OWN device only (localStorage) — it is applied before first paint by EARLY_THEME_SCRIPT and never leaves
 * the device. "Follow the site" simply removes that personal choice.
 */
const listeners = new Set<() => void>();
let siteThemeId = DEFAULT_DARK;

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => void listeners.delete(listener);
}

function currentId() {
  if (typeof document === "undefined") return DEFAULT_DARK;
  const id = document.documentElement.getAttribute("data-theme");
  return id && THEME_IDS.has(id) ? id : DEFAULT_DARK;
}

function readLocal(): string | null {
  try {
    const id = localStorage.getItem(THEME_STORAGE_KEY);
    return id && THEME_IDS.has(id) ? id : null;
  } catch {
    return null;
  }
}

/** Applies a theme to this page only (no saving) — used for live previews. */
export function previewTheme(id: string) {
  if (!THEME_IDS.has(id)) return;
  const root = document.documentElement;
  root.setAttribute("data-theme", id);
  root.classList.toggle("dark", themeMode(id) === "dark");
  root.style.colorScheme = themeMode(id);
  listeners.forEach((listener) => listener());
}

/** Back to what this visitor should see: their own choice if they made one, else the site's theme. */
export function restoreTheme() {
  previewTheme(readLocal() ?? siteThemeId);
}

/** This device's own theme (`null` = follow the site). */
export function setLocalTheme(id: string | null) {
  try {
    if (id && THEME_IDS.has(id)) localStorage.setItem(THEME_STORAGE_KEY, id);
    else localStorage.removeItem(THEME_STORAGE_KEY);
  } catch {
    /* private mode: still apply for this visit */
  }
  previewTheme(id && THEME_IDS.has(id) ? id : siteThemeId);
}

export function getLocalTheme() {
  return readLocal();
}

export function useTheme() {
  const themeId = useSyncExternalStore(subscribe, currentId, () => DEFAULT_DARK);
  return { themeId, resolvedTheme: themeMode(themeId) };
}

export function ThemeProvider({ siteTheme, children }: { siteTheme: string; children: ReactNode }) {
  // When the site theme changes (Ustadhji published) React rewrites <html data-theme>; re-assert a personal choice.
  useEffect(() => {
    siteThemeId = siteTheme;
    restoreTheme();
  }, [siteTheme]);
  return <>{children}</>;
}
