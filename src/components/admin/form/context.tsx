"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import { useFormContext, type FieldErrors, type FieldValues } from "react-hook-form";
import { useTranslations } from "next-intl";
import type { Locale } from "@/lib/constants";
import type { MediaAdminDTO } from "@/lib/types";

/* --------------------------- Content language tab -------------------------- */

const LangContext = createContext<{ lang: Locale; setLang: (l: Locale) => void }>({ lang: "ar", setLang: () => {} });

export function FormLangProvider({ children, initial = "ar" }: { children: ReactNode; initial?: Locale }) {
  const [lang, setLang] = useState<Locale>(initial);
  return <LangContext.Provider value={{ lang, setLang }}>{children}</LangContext.Provider>;
}

export const useFormLang = () => useContext(LangContext);

/* ------------------------------ Media previews ----------------------------- */

const MediaContext = createContext<{
  previews: Record<string, MediaAdminDTO>;
  remember: (m: MediaAdminDTO) => void;
}>({ previews: {}, remember: () => {} });

export function MediaPreviewProvider({ initial, children }: { initial: Record<string, MediaAdminDTO>; children: ReactNode }) {
  const [previews, setPreviews] = useState(initial);
  const remember = useCallback((m: MediaAdminDTO) => setPreviews((p) => ({ ...p, [m.id]: m })), []);
  const value = useMemo(() => ({ previews, remember }), [previews, remember]);
  return <MediaContext.Provider value={value}>{children}</MediaContext.Provider>;
}

export const useMediaPreviews = () => useContext(MediaContext);

/* --------------------------------- Errors --------------------------------- */

export function getPath(obj: unknown, path: string): unknown {
  return path.split(".").reduce<unknown>((acc, key) => (acc && typeof acc === "object" ? (acc as Record<string, unknown>)[key] : undefined), obj);
}

/** Returns a translated error message for a field path (Zod keys → admin/validation messages). */
export function useFieldError(name: string): string | undefined {
  const {
    formState: { errors },
  } = useFormContext();
  const tv = useTranslations("validation");
  const err = getPath(errors, name) as { message?: string } | undefined;
  const msg = err?.message;
  if (!msg) return undefined;
  if (tv.has(msg)) return tv(msg);
  if (msg === "duplicate") return tv("invalid");
  return msg.length < 80 ? msg : tv("invalid");
}

export function hasLangErrors(errors: FieldErrors<FieldValues>, lang: Locale): boolean {
  let found = false;
  const walk = (v: unknown, key?: string) => {
    if (found || !v || typeof v !== "object") return;
    if (key === lang && "message" in (v as object)) {
      found = true;
      return;
    }
    for (const [k, val] of Object.entries(v as object)) if (k !== "ref") walk(val, k);
  };
  walk(errors);
  return found;
}

/** Applies server-side field errors ("seo.title.ar": "tooLong") to the form. */
export function useApplyServerErrors() {
  const { setError } = useFormContext();
  return useCallback(
    (fieldErrors?: Record<string, string>) => {
      if (!fieldErrors) return;
      for (const [path, message] of Object.entries(fieldErrors)) setError(path as never, { type: "server", message });
    },
    [setError],
  );
}

/* --------------------------- Unsaved changes guard -------------------------- */

export function useUnsavedChanges(dirty: boolean) {
  const t = useTranslations("admin.common");
  useEffect(() => {
    if (!dirty) return;
    const onBeforeUnload = (e: BeforeUnloadEvent) => {
      e.preventDefault();
      e.returnValue = "";
    };
    const onClick = (e: MouseEvent) => {
      const a = (e.target as HTMLElement | null)?.closest?.("a");
      if (!a || a.target === "_blank" || e.metaKey || e.ctrlKey || e.shiftKey) return;
      const href = a.getAttribute("href");
      if (!href || href.startsWith("#")) return;
      if (!window.confirm(t("unsavedConfirm"))) {
        e.preventDefault();
        e.stopPropagation();
      }
    };
    window.addEventListener("beforeunload", onBeforeUnload);
    document.addEventListener("click", onClick, true);
    return () => {
      window.removeEventListener("beforeunload", onBeforeUnload);
      document.removeEventListener("click", onClick, true);
    };
  }, [dirty, t]);
}
