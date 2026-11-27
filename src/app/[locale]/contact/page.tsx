import type { Metadata } from "next";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { Clock, ExternalLink, Mail, MapPin, Phone } from "lucide-react";
import { getPage, getServices, getSettings } from "@/lib/content/queries";
import type { Locale } from "@/lib/constants";
import { tl } from "@/lib/i18n-utils";
import { pageMetadata } from "@/lib/page-meta";
import { isPreview } from "@/lib/preview";
import { PageHero } from "@/components/site/PageHero";
import { ContactForm } from "@/components/site/ContactForm";
import { SocialIcon, SocialLinks, whatsappLink } from "@/components/site/SocialIcons";

export async function generateMetadata({ params }: PageProps<"/[locale]/contact">): Promise<Metadata> {
  const { locale } = await params;
  return pageMetadata("contact", locale as Locale, "contact");
}

export default async function ContactPage({ params, searchParams }: PageProps<"/[locale]/contact">) {
  const { locale: raw } = await params;
  const locale = raw as Locale;
  setRequestLocale(locale);
  const sp = await searchParams;
  const preview = await isPreview();
  const [page, settings, services, t] = await Promise.all([
    getPage("contact", preview),
    getSettings(),
    getServices(),
    getTranslations("public"),
  ]);
  const title = tl(page?.title, locale) || t("pages.contact");
  const requested = typeof sp.service === "string" && /^[a-f0-9]{24}$/.test(sp.service) ? sp.service : undefined;
  const wa = whatsappLink(settings.whatsapp, tl(settings.contact.whatsappMessage, locale));
  const address = tl(settings.address, locale);
  const hours = tl(settings.workingHours, locale);

  const info = [
    ...settings.phones.map((p) => ({
      icon: Phone,
      label: tl(p.label, locale) || t("contact.phoneLabel"),
      value: p.number,
      href: `tel:${p.number.replace(/\s/g, "")}`,
      ltr: true,
    })),
    settings.email && { icon: Mail, label: t("contact.emailLabel"), value: settings.email, href: `mailto:${settings.email}`, ltr: true },
    address && { icon: MapPin, label: t("contact.addressLabel"), value: address, href: settings.mapUrl || undefined, ltr: false },
    hours && { icon: Clock, label: t("contact.hoursLabel"), value: hours, href: undefined, ltr: false },
  ].filter(Boolean) as { icon: typeof Phone; label: string; value: string; href?: string; ltr: boolean }[];

  return (
    <>
      <PageHero locale={locale} title={title} subtitle={tl(page?.subtitle, locale)} image={page?.heroImage} crumbs={[{ label: title }]} />
      <section className="surface-light section-pad">
        <div className="container-site grid gap-10 lg:grid-cols-12">
          <aside className="space-y-4 lg:col-span-4">
            <h2 className="font-display text-2xl font-bold text-ink">{t("contact.info")}</h2>
            <ul className="space-y-3">
              {info.map((item) => (
                <li key={`${item.label}-${item.value}`} className="corners corners-hover flex gap-4 border border-ink/10 bg-white p-5">
                  <span className="inline-flex size-11 shrink-0 items-center justify-center bg-ink text-gold">
                    <item.icon className="size-5" aria-hidden="true" />
                  </span>
                  <div className="min-w-0">
                    <p className="text-xs font-semibold text-text/55">{item.label}</p>
                    {item.href ? (
                      <a
                        href={item.href}
                        dir={item.ltr ? "ltr" : undefined}
                        className="mt-1 inline-flex items-center gap-1.5 break-all font-semibold text-ink hover:text-gold-dark"
                        {...(item.href.startsWith("http") ? { target: "_blank", rel: "noopener noreferrer" } : {})}
                      >
                        {item.value}
                        {item.href.startsWith("http") && <ExternalLink className="size-3.5" aria-hidden="true" />}
                      </a>
                    ) : (
                      <p className="mt-1 font-semibold text-ink">{item.value}</p>
                    )}
                  </div>
                </li>
              ))}
            </ul>
            {wa && (
              <a
                href={wa}
                target="_blank"
                rel="noopener noreferrer"
                className="btn w-full bg-[#25D366] text-white hover:bg-[#1ebe5b]"
              >
                <SocialIcon network="whatsapp" className="size-5" />
                {t("contact.whatsappCta")}
              </a>
            )}
            {settings.mapUrl && (
              <a href={settings.mapUrl} target="_blank" rel="noopener noreferrer" className="btn btn-outline-dark w-full">
                <MapPin className="size-4" aria-hidden="true" />
                {t("contact.openMap")}
              </a>
            )}
            <SocialLinks socials={settings.socials} className="pt-2" itemClassName="border border-ink/15 text-ink/70 hover:border-gold hover:text-gold-dark" />
          </aside>

          <div className="corners border border-ink/10 bg-white p-6 shadow-[0_30px_80px_-40px_rgba(8,19,33,0.35)] sm:p-10 lg:col-span-8">
            <h2 className="font-display text-2xl font-bold text-ink">{t("contact.formTitle")}</h2>
            <p className="mb-8 mt-2 text-text/65">{t("contact.formText")}</p>
            {settings.contact.formEnabled ? (
              <ContactForm
                locale={locale}
                services={services.map((s) => ({ id: s.id, title: tl(s.title, locale) }))}
                defaultService={requested}
                privacyNotice={tl(settings.contact.privacyNotice, locale)}
              />
            ) : (
              <p className="py-10 text-center text-text/65">{t("contact.disabled")}</p>
            )}
          </div>
        </div>
      </section>
    </>
  );
}
