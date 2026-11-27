import { getTranslations } from "next-intl/server";
import { Eye } from "lucide-react";

export async function PreviewBanner() {
  const t = await getTranslations("public.preview");
  return (
    <div className="fixed inset-x-0 bottom-0 z-[60] flex items-center justify-center gap-4 bg-gold px-4 py-2.5 text-sm font-semibold text-ink shadow-lg">
      <Eye className="size-4" aria-hidden="true" />
      <span>{t("banner")}</span>
      {/* A plain link: exiting preview is a full navigation to a Route Handler that clears the draft-mode cookie. */}
      {/* eslint-disable-next-line @next/next/no-html-link-for-pages */}
      <a href="/api/preview/exit" className="underline underline-offset-4">
        {t("exit")}
      </a>
    </div>
  );
}
