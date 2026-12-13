"use client";

import { useRef } from "react";
import { useTranslations } from "next-intl";
import { CodeXml, Globe, Mail, Phone, X } from "lucide-react";

/** Site developer credit (not company content, so not managed in the CMS). */
const DEVELOPER = {
  site: "https://alisalhab.com",
  siteLabel: "alisalhab.com",
  phone: "+491773353489",
  phoneLabel: "+49 177 3353489",
  email: "me@alisalhab.com",
} as const;

export function DeveloperCredit() {
  const t = useTranslations("public.footer");
  const dialogRef = useRef<HTMLDialogElement>(null);

  const rows = [
    { icon: Globe, label: t("developerWebsite"), value: DEVELOPER.siteLabel, href: DEVELOPER.site, external: true },
    { icon: Phone, label: t("developerPhone"), value: DEVELOPER.phoneLabel, href: `tel:${DEVELOPER.phone}` },
    { icon: Mail, label: t("developerEmail"), value: DEVELOPER.email, href: `mailto:${DEVELOPER.email}` },
  ];

  return (
    <>
      <button
        type="button"
        onClick={() => dialogRef.current?.showModal()}
        aria-haspopup="dialog"
        className="inline-flex h-7 items-center gap-1.5 rounded-full border border-white/12 px-3 text-white/55 transition-colors hover:border-gold hover:text-gold"
      >
        <CodeXml className="size-3.5" aria-hidden="true" />
        {t("developerButton")}
      </button>

      <dialog
        ref={dialogRef}
        aria-labelledby="developer-dialog-title"
        // Clicking the backdrop (the dialog element itself, outside the panel) closes it.
        onClick={(e) => {
          if (e.target === e.currentTarget) e.currentTarget.close();
        }}
        className="m-auto w-[min(92vw,26rem)] overflow-visible bg-transparent p-0 text-start text-white backdrop:bg-black/70 backdrop:backdrop-blur-sm"
      >
        <div className="relative rounded-2xl border border-gold/30 bg-navy p-6 shadow-2xl sm:p-7">
          <button
            type="button"
            onClick={() => dialogRef.current?.close()}
            aria-label={t("developerClose")}
            className="absolute end-3 top-3 inline-flex size-9 items-center justify-center rounded-full text-white/60 transition-colors hover:bg-white/10 hover:text-white"
          >
            <X className="size-4" aria-hidden="true" />
          </button>

          <span className="inline-flex size-11 items-center justify-center rounded-xl border border-gold/40 text-gold">
            <CodeXml className="size-5" aria-hidden="true" />
          </span>
          <h2 id="developer-dialog-title" className="mt-4 text-lg font-bold text-white">
            {t("developerTitle")}
          </h2>
          <p className="mt-1 text-sm text-white/60">{t("developerIntro")}</p>

          <ul className="mt-5 space-y-2.5">
            {rows.map(({ icon: Icon, label, value, href, external }) => (
              <li key={href}>
                <a
                  href={href}
                  {...(external ? { target: "_blank", rel: "noopener" } : {})}
                  className="flex items-center gap-3 rounded-xl border border-white/10 px-4 py-3 transition-colors hover:border-gold/60 hover:bg-white/5"
                >
                  <Icon className="size-4 shrink-0 text-gold" aria-hidden="true" />
                  <span className="text-sm text-white/60">{label}</span>
                  <span dir="ltr" className="ms-auto text-sm font-semibold text-white">
                    {value}
                  </span>
                </a>
              </li>
            ))}
          </ul>
        </div>
      </dialog>
    </>
  );
}
