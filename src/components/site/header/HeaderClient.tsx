"use client";

import { useCallback, useEffect, useId, useRef, useState } from "react";
import { useTranslations } from "next-intl";
import { ChevronDown, Clock, Globe, Mail, Menu, Phone, X } from "lucide-react";
import { Link, usePathname } from "@/i18n/navigation";
import type { Locale } from "@/lib/constants";
import { tl } from "@/lib/i18n-utils";
import type { NavItemDTO, SiteSettingsDTO } from "@/lib/types";
import { isExternalHref } from "@/lib/href";
import { cn } from "@/lib/utils";
import { Logo } from "../Logo";
import { SocialLinks } from "../SocialIcons";

type HeaderSettings = Pick<
  SiteSettingsDTO,
  "logo" | "logoAlt" | "shortName" | "companyName" | "phones" | "email" | "workingHours" | "socials" | "topBar" | "quoteCta"
>;

type Props = { locale: Locale; items: NavItemDTO[]; settings: HeaderSettings };

function isActive(pathname: string, href: string) {
  if (href === "/") return pathname === "/";
  return pathname === href || pathname.startsWith(`${href}/`);
}

function NavHref({
  item,
  className,
  children,
  onNavigate,
  ...rest
}: {
  item: { href: string; newTab: boolean };
  className?: string;
  children: React.ReactNode;
  onNavigate?: () => void;
} & Omit<React.AnchorHTMLAttributes<HTMLAnchorElement>, "href">) {
  if (isExternalHref(item.href) || item.href.startsWith("mailto:") || item.href.startsWith("tel:") || item.href.startsWith("#")) {
    return (
      <a
        href={item.href}
        className={className}
        onClick={onNavigate}
        {...(item.newTab ? { target: "_blank", rel: "noopener noreferrer" } : {})}
        {...rest}
      >
        {children}
      </a>
    );
  }
  return (
    <Link
      href={item.href}
      className={className}
      onClick={onNavigate}
      {...(item.newTab ? { target: "_blank", rel: "noopener noreferrer" } : {})}
      {...rest}
    >
      {children}
    </Link>
  );
}

export function LanguageSwitcher({ locale, className }: { locale: Locale; className?: string }) {
  const pathname = usePathname();
  const t = useTranslations("public.nav");
  const target: Locale = locale === "ar" ? "en" : "ar";
  return (
    <Link
      href={pathname}
      locale={target}
      hrefLang={target}
      className={cn("inline-flex items-center gap-2 text-sm font-semibold transition-colors hover:text-gold", className)}
      aria-label={t("switchLanguage")}
    >
      <Globe className="size-4" aria-hidden="true" />
      <span lang={target}>{target === "en" ? "English" : "العربية"}</span>
    </Link>
  );
}

export function HeaderClient({ locale, items, settings }: Props) {
  const t = useTranslations("public.nav");
  const pathname = usePathname();
  const [solid, setSolid] = useState(false);
  const [open, setOpen] = useState(false);
  const [expanded, setExpanded] = useState<string | null>(null);
  const drawerRef = useRef<HTMLDivElement>(null);
  const toggleRef = useRef<HTMLButtonElement>(null);
  const drawerId = useId();

  useEffect(() => {
    const onScroll = () => setSolid(window.scrollY > 40);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  const close = useCallback(() => {
    setOpen(false);
    toggleRef.current?.focus();
  }, []);

  // Close the drawer on navigation (state adjusted during render, no effect needed).
  const [lastPath, setLastPath] = useState(pathname);
  if (lastPath !== pathname) {
    setLastPath(pathname);
    setOpen(false);
  }

  // Drawer: scroll lock, Escape to close, focus trap.
  useEffect(() => {
    if (!open) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const panel = drawerRef.current;
    panel?.querySelector<HTMLElement>("a,button")?.focus();
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") close();
      if (e.key === "Tab" && panel) {
        const focusables = [...panel.querySelectorAll<HTMLElement>("a[href],button:not([disabled])")];
        if (focusables.length === 0) return;
        const first = focusables[0]!;
        const last = focusables[focusables.length - 1]!;
        if (e.shiftKey && document.activeElement === first) {
          e.preventDefault();
          last.focus();
        } else if (!e.shiftKey && document.activeElement === last) {
          e.preventDefault();
          first.focus();
        }
      }
    };
    document.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = prev;
      document.removeEventListener("keydown", onKey);
    };
  }, [open, close]);

  const phone = settings.phones[0]?.number;
  const hours = tl(settings.workingHours, locale);
  const showTopBar =
    settings.topBar.enabled &&
    ((settings.topBar.showPhone && phone) ||
      (settings.topBar.showEmail && settings.email) ||
      (settings.topBar.showHours && hours));
  const quoteLabel = tl(settings.quoteCta.label, locale) || t("requestQuote");

  return (
    <>
      <header
        className="site-header fixed inset-x-0 top-0 z-50 text-white"
        data-solid={solid || open ? "true" : "false"}
      >
        {showTopBar && (
          <div className="topbar hidden h-[var(--topbar-h)] border-b border-white/10 text-[0.8rem] text-white/70 lg:block">
            <div className="container-site flex h-full items-center justify-between gap-6">
              <ul className="flex items-center gap-6">
                {settings.topBar.showPhone && phone && (
                  <li>
                    <a href={`tel:${phone.replace(/\s/g, "")}`} className="inline-flex items-center gap-2 hover:text-gold" dir="ltr">
                      <Phone className="size-3.5 text-gold" aria-hidden="true" />
                      {phone}
                    </a>
                  </li>
                )}
                {settings.topBar.showEmail && settings.email && (
                  <li>
                    <a href={`mailto:${settings.email}`} className="inline-flex items-center gap-2 hover:text-gold">
                      <Mail className="size-3.5 text-gold" aria-hidden="true" />
                      <span dir="ltr">{settings.email}</span>
                    </a>
                  </li>
                )}
                {settings.topBar.showHours && hours && (
                  <li className="inline-flex items-center gap-2">
                    <Clock className="size-3.5 text-gold" aria-hidden="true" />
                    {hours}
                  </li>
                )}
              </ul>
              {settings.topBar.showSocials && (
                <SocialLinks socials={settings.socials} className="gap-0" itemClassName="size-7 hover:text-gold" />
              )}
            </div>
          </div>
        )}

        <div className="container-site flex h-[var(--header-h)] items-center justify-between gap-6">
          <Link href="/" className="shrink-0" aria-label={tl(settings.companyName, locale)}>
            <Logo settings={settings} locale={locale} tone="light" />
          </Link>

          <nav aria-label={t("mainNav")} className="hidden xl:block">
            <ul className="flex items-center gap-7 text-[0.95rem] font-semibold">
              {items.map((item) => {
                const active = isActive(pathname, item.href);
                if (item.children.length > 0) {
                  return (
                    <li key={item.id} className="has-dropdown relative">
                      <NavHref
                        item={item}
                        className="nav-link inline-flex items-center gap-1"
                        aria-current={active ? "page" : undefined}
                        aria-haspopup="true"
                      >
                        {tl(item.label, locale)}
                        <ChevronDown className="size-3.5 opacity-70" aria-hidden="true" />
                      </NavHref>
                      <div className="dropdown-panel absolute start-1/2 top-full z-20 w-72 -translate-x-1/2 pt-4 rtl:translate-x-1/2">
                        <ul className="border border-white/10 bg-ink/95 p-2 shadow-2xl backdrop-blur-xl">
                          {item.children.map((child) => (
                            <li key={child.id}>
                              <NavHref
                                item={child}
                                className={cn(
                                  "flex items-center gap-3 px-4 py-2.5 text-sm font-medium text-white/80 transition-colors hover:bg-white/5 hover:text-gold",
                                  isActive(pathname, child.href) && "text-gold",
                                )}
                              >
                                <span className="size-1.5 rotate-45 bg-gold/70" aria-hidden="true" />
                                {tl(child.label, locale)}
                              </NavHref>
                            </li>
                          ))}
                        </ul>
                      </div>
                    </li>
                  );
                }
                return (
                  <li key={item.id}>
                    <NavHref item={item} className="nav-link" aria-current={active ? "page" : undefined}>
                      {tl(item.label, locale)}
                    </NavHref>
                  </li>
                );
              })}
            </ul>
          </nav>

          <div className="flex items-center gap-4">
            <LanguageSwitcher locale={locale} className="hidden sm:inline-flex" />
            {settings.quoteCta.enabled && (
              <NavHref
                item={{ href: settings.quoteCta.href || "/contact", newTab: false }}
                className="btn btn-gold hidden min-h-10 px-5 py-2 text-sm md:inline-flex"
              >
                {quoteLabel}
              </NavHref>
            )}
            <button
              ref={toggleRef}
              type="button"
              className="inline-flex size-11 items-center justify-center border border-white/15 text-white transition-colors hover:border-gold hover:text-gold xl:hidden"
              aria-expanded={open}
              aria-controls={drawerId}
              aria-label={open ? t("closeMenu") : t("openMenu")}
              onClick={() => setOpen((v) => !v)}
            >
              {open ? <X className="size-5" /> : <Menu className="size-5" />}
            </button>
          </div>
        </div>
      </header>

      {/* Mobile drawer */}
      <div
        className={cn(
          "fixed inset-0 z-40 bg-black/60 backdrop-blur-sm transition-opacity duration-300 xl:hidden",
          open ? "opacity-100" : "pointer-events-none opacity-0",
        )}
        aria-hidden="true"
        onClick={close}
      />
      <div
        id={drawerId}
        ref={drawerRef}
        role="dialog"
        aria-modal="true"
        aria-label={t("menu")}
        className={cn(
          "fixed inset-y-0 start-0 z-50 flex w-[min(88vw,380px)] flex-col overflow-y-auto bg-ink text-white shadow-2xl transition-transform duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] xl:hidden",
          open ? "translate-x-0" : "pointer-events-none ltr:-translate-x-full rtl:translate-x-full",
        )}
        {...(!open ? { inert: true } : {})}
      >
        <div className="flex items-center justify-between border-b border-white/10 p-5">
          <Logo settings={settings} locale={locale} tone="light" />
          <button
            type="button"
            onClick={close}
            className="inline-flex size-10 items-center justify-center border border-white/15 hover:border-gold hover:text-gold"
            aria-label={t("closeMenu")}
          >
            <X className="size-5" />
          </button>
        </div>
        <nav aria-label={t("mainNav")} className="flex-1 p-5">
          <ul className="space-y-1">
            {items.map((item) => {
              const active = isActive(pathname, item.href);
              const hasChildren = item.children.length > 0;
              const isOpen = expanded === item.id;
              return (
                <li key={item.id} className="border-b border-white/5">
                  <div className="flex items-center">
                    <NavHref
                      item={item}
                      onNavigate={() => setOpen(false)}
                      className={cn("flex-1 py-3.5 text-lg font-semibold", active ? "text-gold" : "text-white/90")}
                      aria-current={active ? "page" : undefined}
                    >
                      {tl(item.label, locale)}
                    </NavHref>
                    {hasChildren && (
                      <button
                        type="button"
                        className="inline-flex size-10 items-center justify-center text-white/70"
                        aria-expanded={isOpen}
                        aria-label={t("toggleSubmenu")}
                        onClick={() => setExpanded(isOpen ? null : item.id)}
                      >
                        <ChevronDown className={cn("size-4 transition-transform", isOpen && "rotate-180")} />
                      </button>
                    )}
                  </div>
                  {hasChildren && isOpen && (
                    <ul className="pb-3 ps-3">
                      {item.children.map((child) => (
                        <li key={child.id}>
                          <NavHref
                            item={child}
                            onNavigate={() => setOpen(false)}
                            className="block py-2 text-sm text-white/70 hover:text-gold"
                          >
                            {tl(child.label, locale)}
                          </NavHref>
                        </li>
                      ))}
                    </ul>
                  )}
                </li>
              );
            })}
          </ul>
          <div className="mt-6 flex flex-col gap-4">
            <LanguageSwitcher locale={locale} className="text-white/80" />
            {settings.quoteCta.enabled && (
              <NavHref
                item={{ href: settings.quoteCta.href || "/contact", newTab: false }}
                onNavigate={() => setOpen(false)}
                className="btn btn-gold w-full"
              >
                {quoteLabel}
              </NavHref>
            )}
          </div>
        </nav>
        <div className="space-y-3 border-t border-white/10 p-5 text-sm text-white/70">
          {phone && (
            <a href={`tel:${phone.replace(/\s/g, "")}`} className="flex items-center gap-3 hover:text-gold" dir="ltr">
              <Phone className="size-4 text-gold" aria-hidden="true" />
              {phone}
            </a>
          )}
          {settings.email && (
            <a href={`mailto:${settings.email}`} className="flex items-center gap-3 hover:text-gold">
              <Mail className="size-4 text-gold" aria-hidden="true" />
              <span dir="ltr">{settings.email}</span>
            </a>
          )}
          <SocialLinks socials={settings.socials} itemClassName="border border-white/10 hover:border-gold hover:text-gold" />
        </div>
      </div>
    </>
  );
}
