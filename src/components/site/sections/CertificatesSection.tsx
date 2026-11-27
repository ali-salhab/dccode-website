import { getTranslations } from "next-intl/server";
import { Award } from "lucide-react";
import { getCertificates } from "@/lib/content/queries";
import type { Locale } from "@/lib/constants";
import { formatDate, tl } from "@/lib/i18n-utils";
import type { CertificateDTO, HomeSectionDTO } from "@/lib/types";
import { cn } from "@/lib/utils";
import { MediaImage } from "../MediaImage";
import { SectionHeader } from "../SectionHeader";
import { SectionShell } from "../SectionShell";

export function CertificateCard({ cert, locale, dark, validUntil }: { cert: CertificateDTO; locale: Locale; dark: boolean; validUntil: string }) {
  return (
    <article
      data-reveal
      className={cn("corners corners-hover flex flex-col border", dark ? "border-white/10 bg-white/[0.03]" : "border-ink/10 bg-white")}
    >
      <div className="relative flex aspect-[4/3] items-center justify-center overflow-hidden bg-paper">
        {cert.image ? (
          <MediaImage media={cert.image} locale={locale} sizes="320px" maxWidth={960} imgClassName="max-h-full w-auto object-contain p-4" />
        ) : (
          <Award className="size-14 text-gold/60" strokeWidth={1.2} aria-hidden="true" />
        )}
      </div>
      <div className="p-5">
        <h3 className={cn("text-lg font-bold", dark ? "text-white" : "text-ink")}>{tl(cert.title, locale)}</h3>
        {tl(cert.issuer, locale) && <p className="mt-1 text-sm text-gold">{tl(cert.issuer, locale)}</p>}
        {cert.expiryDate && (
          <p className={cn("mt-2 text-xs", dark ? "text-white/50" : "text-text/50")}>
            {validUntil}: {formatDate(cert.expiryDate, locale)}
          </p>
        )}
      </div>
    </article>
  );
}

export async function CertificatesSection({ section, locale }: { section: HomeSectionDTO; locale: Locale }) {
  const [certs, t] = await Promise.all([getCertificates(), getTranslations("public.certificates")]);
  if (certs.length === 0) return null;
  const dark = section.theme === "dark";
  const list = section.limit ? certs.slice(0, section.limit) : certs;
  return (
    <SectionShell theme={section.theme} labelledBy="certs-heading">
      <SectionHeader
        id="certs-heading"
        tone={dark ? "light" : "dark"}
        eyebrow={tl(section.eyebrow, locale)}
        heading={tl(section.heading, locale) || t("title")}
        description={tl(section.description, locale)}
        className="mb-14"
      />
      <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
        {list.map((c) => (
          <CertificateCard key={c.id} cert={c} locale={locale} dark={dark} validUntil={t("validUntil")} />
        ))}
      </div>
    </SectionShell>
  );
}
