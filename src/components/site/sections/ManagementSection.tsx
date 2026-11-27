import { getTranslations } from "next-intl/server";
import { ArrowRight, Quote } from "lucide-react";
import { Link } from "@/i18n/navigation";
import { getManagementMessage } from "@/lib/content/queries";
import type { Locale } from "@/lib/constants";
import { tl } from "@/lib/i18n-utils";
import { richToPlainText } from "@/lib/richtext/schema";
import type { HomeSectionDTO } from "@/lib/types";
import { cn } from "@/lib/utils";
import { HighlightText } from "../HighlightText";
import { MediaImage } from "../MediaImage";
import { SectionShell } from "../SectionShell";

export async function ManagementSection({ section, locale, preview }: { section: HomeSectionDTO; locale: Locale; preview: boolean }) {
  const [msg, t] = await Promise.all([getManagementMessage(preview), getTranslations("public.management")]);
  if (!msg) return null;
  const dark = section.theme === "dark";
  const excerpt =
    tl(msg.excerpt, locale) ||
    richToPlainText(msg.message.doc[locale] ?? msg.message.doc[locale === "ar" ? "en" : "ar"], 420);
  if (!excerpt) return null;
  const ctaLabel = tl(section.cta.label, locale) || t("readFull");
  const name = tl(msg.name, locale);
  const position = tl(msg.position, locale);

  return (
    <SectionShell theme={section.theme} alt labelledBy="management-heading">
      <div className={cn("grid items-center gap-12 lg:gap-20", msg.portrait ? "lg:grid-cols-12" : "")}>
        {msg.portrait && (
          <div className="relative lg:col-span-4" data-reveal>
            <div className="absolute -bottom-5 -end-5 -z-10 h-full w-full border border-gold/40" aria-hidden="true" />
            <div className="corners relative aspect-[4/5] overflow-hidden bg-ink">
              <MediaImage media={msg.portrait} locale={locale} fill sizes="(min-width: 1024px) 380px, 100vw" maxWidth={960} />
            </div>
          </div>
        )}
        <div className={cn(msg.portrait ? "lg:col-span-8" : "mx-auto max-w-4xl text-center")}>
          <p className={cn("eyebrow mb-5", !msg.portrait && "center")} data-reveal>
            {tl(section.eyebrow, locale) || t("title")}
          </p>
          <h2
            id="management-heading"
            data-reveal
            className={cn("font-display text-[clamp(1.75rem,3.2vw,2.6rem)] font-bold leading-snug", dark ? "text-white" : "text-ink")}
          >
            <HighlightText text={tl(section.heading, locale) || tl(msg.heading, locale)} />
          </h2>
          <blockquote data-reveal className="relative mt-8">
            <Quote className={cn("size-10 text-gold/40", msg.portrait ? "absolute -start-2 -top-3 text-gold/25" : "mx-auto mb-3")} aria-hidden="true" />
            <p className={cn("relative text-lg leading-loose", dark ? "text-white/75" : "text-text/75")}>{excerpt}</p>
          </blockquote>
          {(name || position) && (
            <div data-reveal className={cn("mt-8 flex items-center gap-4", !msg.portrait && "justify-center")}>
              <span className="h-px w-10 bg-gold" aria-hidden="true" />
              <div>
                {name && <p className={cn("font-bold", dark ? "text-white" : "text-ink")}>{name}</p>}
                {position && <p className="text-sm text-gold">{position}</p>}
              </div>
            </div>
          )}
          {section.cta.href !== "#" && (
            <div data-reveal className="mt-10">
              <Link href={section.cta.href || "/management"} className={cn("btn", dark ? "btn-outline-light" : "btn-outline-dark")}>
                {ctaLabel}
                <ArrowRight className="btn-arrow size-4" aria-hidden="true" />
              </Link>
            </div>
          )}
        </div>
      </div>
    </SectionShell>
  );
}
