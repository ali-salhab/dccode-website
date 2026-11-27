"use client";

import { useCallback, useEffect, useSyncExternalStore } from "react";

export type ThemeChoice = "light" | "dark" | "system";
const STORAGE_KEY = "dccode-admin-theme";
const EVENT = "dccode-theme-change";

/**
 * Inline script (rendered by a Server Component with the CSP nonce) that
 * applies the stored theme before first paint, avoiding a flash.
 */
export const THEME_INIT_SCRIPT = `(function(){try{var t=localStorage.getItem("${STORAGE_KEY}")||"system";var d=t==="dark"||(t==="system"&&window.matchMedia("(prefers-color-scheme: dark)").matches);document.documentElement.classList.toggle("dark",d);document.documentElement.style.colorScheme=d?"dark":"light"}catch(e){}})();`;

function readStored(): ThemeChoice {
  try {
    const v = localStorage.getItem(STORAGE_KEY);
    return v === "light" || v === "dark" || v === "system" ? v : "system";
  } catch {
    return "system";
  }
}

function subscribe(onChange: () => void) {
  const mql = window.matchMedia("(prefers-color-scheme: dark)");
  window.addEventListener(EVENT, onChange);
  window.addEventListener("storage", onChange);
  mql.addEventListener("change", onChange);
  return () => {
    window.removeEventListener(EVENT, onChange);
    window.removeEventListener("storage", onChange);
    mql.removeEventListener("change", onChange);
  };
}

function resolve(theme: ThemeChoice): "light" | "dark" {
  return theme === "dark" || (theme === "system" && window.matchMedia("(prefers-color-scheme: dark)").matches) ? "dark" : "light";
}

/** Light/dark/system theme for the admin dashboard, persisted in localStorage. */
export function useAdminTheme() {
  const theme = useSyncExternalStore(subscribe, readStored, () => "system" as ThemeChoice);
  const resolved = useSyncExternalStore(
    subscribe,
    () => resolve(readStored()),
    () => "light" as const,
  );

  // Keep the <html> class in sync with the current choice (an external system).
  useEffect(() => {
    document.documentElement.classList.toggle("dark", resolved === "dark");
    document.documentElement.style.colorScheme = resolved;
  }, [resolved]);

  const setTheme = useCallback((t: ThemeChoice) => {
    try {
      localStorage.setItem(STORAGE_KEY, t);
    } catch {
      /* storage unavailable */
    }
    window.dispatchEvent(new Event(EVENT));
  }, []);

  return { theme, resolved, setTheme };
}

export function AdminThemeProvider({ children }: { children: React.ReactNode }) {
  useAdminTheme();
  return <>{children}</>;
}
