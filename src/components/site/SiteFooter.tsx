import { getTranslations } from "next-intl/server";
import { Mail, MapPin, Phone, Clock, ArrowUp } from "lucide-react";
import { Link } from "@/i18n/navigation";
import { getNavigation, getServices, getSettings } from "@/lib/content/queries";
import type { Locale } from "@/lib/constants";
import { tl } from "@/lib/i18n-utils";
import { isExternalHref } from "@/lib/href";
import { Logo } from "./Logo";
import { SocialLinks } from "./SocialIcons";
import { DeveloperCredit } from "./DeveloperCredit";

function FooterLink({ href, children, newTab }: { href: string; children: React.ReactNode; newTab?: boolean }) {
  const cls = "group inline-flex items-center gap-2 text-white/65 transition-colors hover:text-gold";
  const inner = (
    <>
      <span className="h-px w-3 bg-gold/50 transition-all group-hover:w-5 group-hover:bg-gold" aria-hidden="true" />
      {children}
    </>
  );
  if (isExternalHref(href)) {
    return (
      <a href={href} className={cls} {...(newTab ? { target: "_blank", rel: "noopener noreferrer" } : {})}>
        {inner}
      </a>
    );
  }
  return (
    <Link href={href} className={cls}>
      {inner}
    </Link>
  );
}

export async function SiteFooter({ locale }: { locale: Locale }) {
  const [settings, footerNav, headerNav, services, t] = await Promise.all([
    getSettings(),
    getNavigation("footer"),
    getNavigation("header"),
    getServices(),
    getTranslations("public.footer"),
  ]);
  const quickLinks = (footerNav.length ? footerNav : headerNav).filter((i) => i.kind === "link" || i.href);
  const year = new Date().getFullYear();
  const company = tl(settings.companyName, locale);
  const phone = settings.phones;
  const address = tl(settings.address, locale);
  const hours = tl(settings.workingHours, locale);
  const footerServices = settings.footer.servicesLimit > 0 ? services.slice(0, settings.footer.servicesLimit) : [];

  return (
    <footer className="surface-dark border-t border-gold/30 text-sm" aria-labelledby="footer-heading">
      <h2 id="footer-heading" className="sr-only">
        {t("heading")}
      </h2>
      <div className="container-site grid gap-12 py-16 md:grid-cols-2 lg:grid-cols-12 lg:py-20">
        <div className="lg:col-span-4">
          <Logo settings={settings} locale={locale} tone="light" />
          {tl(settings.footer.about, locale) && (
            <p className="mt-6 max-w-sm leading-relaxed text-white/65">{tl(settings.footer.about, locale)}</p>
          )}
          {settings.footer.showSocials && (
            <SocialLinks
              socials={settings.socials}
              className="mt-6"
              itemClassName="border border-white/12 text-white/70 hover:border-gold hover:text-gold"
            />
          )}
        </div>

        {settings.footer.showQuickLinks && quickLinks.length > 0 && (
          <nav aria-label={t("quickLinks")} className="lg:col-span-2">
            <h3 className="mb-5 text-base font-bold text-white">{t("quickLinks")}</h3>
            <ul className="space-y-3">
              {quickLinks.map((item) => (
                <li key={item.id}>
                  <FooterLink href={item.href} newTab={item.newTab}>
                    {tl(item.label, locale)}
                  </FooterLink>
                </li>
              ))}
            </ul>
          </nav>
        )}

        {settings.footer.showServices && footerServices.length > 0 && (
          <nav aria-label={t("services")} className="lg:col-span-3">
            <h3 className="mb-5 text-base font-bold text-white">{t("services")}</h3>
            <ul className="space-y-3">
              {footerServices.map((s) => (
                <li key={s.id}>
                  <FooterLink href={`/services/${s.slug}`}>{tl(s.title, locale)}</FooterLink>
                </li>
              ))}
            </ul>
          </nav>
        )}

        {settings.footer.showContact && (
          <div className="lg:col-span-3">
            <h3 className="mb-5 text-base font-bold text-white">{t("contact")}</h3>
            <ul className="space-y-4 text-white/70">
              {address && (
                <li className="flex gap-3">
                  <MapPin className="mt-1 size-4 shrink-0 text-gold" aria-hidden="true" />
                  {settings.mapUrl ? (
                    <a href={settings.mapUrl} target="_blank" rel="noopener noreferrer" className="hover:text-gold">
                      {address}
                    </a>
                  ) : (
                    <span>{address}</span>
                  )}
                </li>
              )}
              {phone.map((p) => (
                <li key={p.number} className="flex gap-3">
                  <Phone className="mt-1 size-4 shrink-0 text-gold" aria-hidden="true" />
                  <a href={`tel:${p.number.replace(/\s/g, "")}`} className="hover:text-gold" dir="ltr">
                    {p.number}
                  </a>
                </li>
              ))}
              {settings.email && (
                <li className="flex gap-3">
                  <Mail className="mt-1 size-4 shrink-0 text-gold" aria-hidden="true" />
                  <a href={`mailto:${settings.email}`} className="hover:text-gold" dir="ltr">
                    {settings.email}
                  </a>
                </li>
              )}
              {hours && (
                <li className="flex gap-3">
                  <Clock className="mt-1 size-4 shrink-0 text-gold" aria-hidden="true" />
                  <span>{hours}</span>
                </li>
              )}
            </ul>
          </div>
        )}
      </div>

      <div className="border-t border-white/10">
        <div className="container-site flex flex-col items-center justify-between gap-4 py-6 text-xs text-white/50 md:flex-row">
          <p>
            © {year} {company}. {tl(settings.copyright, locale) || t("rights")}
          </p>
          <ul className="flex flex-wrap items-center justify-center gap-x-6 gap-y-3">
            <li>
              <Link href="/privacy" className="hover:text-gold">
                {t("privacy")}
              </Link>
            </li>
            <li>
              <Link href="/terms" className="hover:text-gold">
                {t("terms")}
              </Link>
            </li>
            <li>
              <a href="#top" className="inline-flex items-center gap-1 hover:text-gold">
                <ArrowUp className="size-3.5" aria-hidden="true" />
                {t("backToTop")}
              </a>
            </li>
            <li>
              <DeveloperCredit />
            </li>
          </ul>
        </div>
      </div>
    </footer>
  );
}
