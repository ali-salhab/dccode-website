"use client";

import { useEffect } from "react";
import { useTranslations } from "next-intl";
import { RefreshCw } from "lucide-react";

export default function ErrorPage({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  const t = useTranslations("public.error");
  useEffect(() => {
    console.error(error);
  }, [error]);
  return (
    <section className="surface-dark flex min-h-[70vh] items-center pt-[var(--header-h)]">
      <div className="container-site py-24 text-center">
        <h1 className="font-display text-3xl font-bold text-white">{t("title")}</h1>
        <p className="mx-auto mt-4 max-w-md text-white/65">{t("text")}</p>
        {error.digest && (
          <p className="mt-3 text-xs text-white/40" dir="ltr">
            Ref: {error.digest}
          </p>
        )}
        <button type="button" onClick={reset} className="btn btn-gold mt-10">
          <RefreshCw className="size-4" aria-hidden="true" />
          {t("retry")}
        </button>
      </div>
    </section>
  );
}
