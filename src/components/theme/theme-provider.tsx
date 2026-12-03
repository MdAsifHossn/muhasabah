"use client";

import { useEffect, useSyncExternalStore, type ReactNode } from "react";

import { DEFAULT_DARK, DEFAULT_LIGHT, THEME_IDS, THEME_STORAGE_KEY, themeMode, type ThemeMode } from "@/lib/themes";

/**
 * Theme state lives on <html data-theme="…" class="dark?">. The inline script in the root layout sets it
 * before first paint; this module changes it, remembers the choice (localStorage) and notifies listeners.
 * `useTheme()` keeps the small API the header / menus already use (resolvedTheme, setTheme).
 */
const listeners = new Set<() => void>();
const LAST_KEY = (mode: ThemeMode) => `${THEME_STORAGE_KEY}.last.${mode}`;

const notify = () => listeners.forEach((listener) => listener());
function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => void listeners.delete(listener);
}

function currentId() {
  if (typeof document === "undefined") return DEFAULT_DARK;
  const id = document.documentElement.getAttribute("data-theme");
  return id && THEME_IDS.has(id) ? id : DEFAULT_DARK;
}

function readStored(key: string) {
  try {
    return window.localStorage.getItem(key);
  } catch {
    return null;
  }
}

function writeStored(key: string, value: string) {
  try {
    window.localStorage.setItem(key, value);
  } catch {
    /* storage blocked — the choice lasts until reload */
  }
}

function apply(id: string) {
  const mode = themeMode(id);
  const root = document.documentElement;
  root.setAttribute("data-theme", id);
  root.classList.toggle("dark", mode === "dark");
  root.style.colorScheme = mode;
}

/** `value` is a theme id, "auto" (follow the device) or the legacy "light" / "dark". */
export function setTheme(value: string) {
  let id = value;
  if (value === "auto") id = window.matchMedia("(prefers-color-scheme: light)").matches ? DEFAULT_LIGHT : DEFAULT_DARK;
  else if (value === "light") id = readStored(LAST_KEY("light")) || DEFAULT_LIGHT;
  else if (value === "dark") id = readStored(LAST_KEY("dark")) || DEFAULT_DARK;
  if (!THEME_IDS.has(id)) id = DEFAULT_DARK;
  apply(id);
  // Remember the choice and, per mode, the last theme used — so the header sun/moon flips between favourites.
  writeStored(THEME_STORAGE_KEY, value === "auto" ? "auto" : id);
  writeStored(LAST_KEY(themeMode(id)), id);
  notify();
}

export function useTheme() {
  const themeId = useSyncExternalStore(subscribe, currentId, () => DEFAULT_DARK);
  const mode = themeMode(themeId);
  return {
    themeId,
    /** The saved preference: a theme id, or "auto". */
    theme: useSyncExternalStore(subscribe, () => (readStored(THEME_STORAGE_KEY) === "auto" ? "auto" : currentId()), () => DEFAULT_DARK),
    resolvedTheme: mode,
    setTheme,
  };
}

export function ThemeProvider({ children }: { children: ReactNode }) {
  // "auto" follows the device live.
  useEffect(() => {
    const query = window.matchMedia("(prefers-color-scheme: light)");
    const onChange = () => {
      if (readStored(THEME_STORAGE_KEY) === "auto") setTheme("auto");
    };
    query.addEventListener("change", onChange);
    return () => query.removeEventListener("change", onChange);
  }, []);
  return <>{children}</>;
}
