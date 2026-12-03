"use client";

import { useSyncExternalStore, type ReactNode } from "react";

import { DEFAULT_DARK, THEME_IDS, themeMode } from "@/lib/themes";

/**
 * The site theme is chosen by Ustadhji and rendered by the server on <html data-theme="…" class="dark?">,
 * so every visitor sees the same look. This module only reads it (components that need dark/light)
 * and lets the Ustadhji appearance editor PREVIEW another theme before saving it.
 */
const listeners = new Set<() => void>();

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => void listeners.delete(listener);
}

function currentId() {
  if (typeof document === "undefined") return DEFAULT_DARK;
  const id = document.documentElement.getAttribute("data-theme");
  return id && THEME_IDS.has(id) ? id : DEFAULT_DARK;
}

/** Applies a theme to this page only (no saving) — used for the live preview in the editor. */
export function previewTheme(id: string) {
  if (!THEME_IDS.has(id)) return;
  const root = document.documentElement;
  root.setAttribute("data-theme", id);
  root.classList.toggle("dark", themeMode(id) === "dark");
  root.style.colorScheme = themeMode(id);
  listeners.forEach((listener) => listener());
}

export function useTheme() {
  const themeId = useSyncExternalStore(subscribe, currentId, () => DEFAULT_DARK);
  return { themeId, resolvedTheme: themeMode(themeId) };
}

export function ThemeProvider({ children }: { children: ReactNode }) {
  return <>{children}</>;
}
