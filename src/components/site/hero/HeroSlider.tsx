"use client";

import { useCallback, useEffect, useRef, useState, type CSSProperties } from "react";
import { useTranslations } from "next-intl";
import { ArrowRight } from "lucide-react";
import { Link } from "@/i18n/navigation";
import type { Locale } from "@/lib/constants";
import { tl } from "@/lib/i18n-utils";
import type { HeroSlideDTO, SiteSettingsDTO } from "@/lib/types";
import { isExternalHref } from "@/lib/href";
import { cn } from "@/lib/utils";
import { HighlightText } from "../HighlightText";
import { MediaImage } from "../MediaImage";
import { StarParticles } from "./StarParticles";
import { usePrefersReducedMotion } from "@/hooks/use-media-query";

type Props = {
  slides: HeroSlideDTO[];
  settings: SiteSettingsDTO["hero"];
  locale: Locale;
};

function CtaLink({ href, className, children }: { href: string; className: string; children: React.ReactNode }) {
  if (isExternalHref(href) || href.startsWith("#") || href.startsWith("tel:") || href.startsWith("mailto:")) {
    return (
      <a href={href} className={className} {...(isExternalHref(href) ? { target: "_blank", rel: "noopener noreferrer" } : {})}>
        {children}
      </a>
    );
  }
  return (
    <Link href={href} className={className}>
      {children}
    </Link>
  );
}

export function HeroSlider({ slides, settings, locale }: Props) {
  const t = useTranslations("public.hero");
  const [index, setIndex] = useState(0);
  const [loaded, setLoaded] = useState<Set<number>>(() => new Set([0]));
  const reducedMotion = usePrefersReducedMotion();
  const [paused, setPaused] = useState(false);
  const bgRef = useRef<HTMLDivElement>(null);
  const sectionRef = useRef<HTMLElement>(null);
  const count = slides.length;
  const duration = Math.min(Math.max(settings.slideDuration, 4), 30);

  const goTo = useCallback(
    (i: number) => {
      const next = (i + count) % count;
      setLoaded((prev) => (prev.has(next) ? prev : new Set(prev).add(next)));
      setIndex(next);
    },
    [count],
  );

  // Autoplay (disabled for a single slide or reduced motion; paused when the tab is hidden).
  useEffect(() => {
    if (count < 2 || reducedMotion || paused) return;
    // Warm the next image shortly before it is shown.
    const preload = window.setTimeout(
      () => setLoaded((prev) => new Set(prev).add((index + 1) % count)),
      Math.max(duration * 1000 - 2500, 500),
    );
    const timer = window.setTimeout(() => goTo(index + 1), duration * 1000);
    return () => {
      window.clearTimeout(preload);
      window.clearTimeout(timer);
    };
  }, [index, count, duration, reducedMotion, paused, goTo]);

  useEffect(() => {
    const onVis = () => setPaused(document.visibilityState !== "visible");
    document.addEventListener("visibilitychange", onVis);
    return () => document.removeEventListener("visibilitychange", onVis);
  }, []);

  // Subtle parallax on the background layer.
  useEffect(() => {
    if (!settings.parallaxEnabled || reducedMotion) return;
    const bg = bgRef.current;
    if (!bg) return;
    let ticking = false;
    const onScroll = () => {
      if (ticking) return;
      ticking = true;
      requestAnimationFrame(() => {
        const y = window.scrollY;
        if (y < window.innerHeight * 1.2) bg.style.transform = `translate3d(0, ${y * 0.28}px, 0)`;
        ticking = false;
      });
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, [settings.parallaxEnabled, reducedMotion]);

  const slide = slides[index];
  if (!slide) return null;
  const overlay = slide.overlayOpacity ?? settings.overlayOpacity;
  const eyebrow = tl(slide.eyebrow, locale);
  const heading = tl(slide.heading, locale);
  const description = tl(slide.description, locale);
  const primary = slide.primaryCta.href && tl(slide.primaryCta.label, locale) ? slide.primaryCta : null;
  const secondary = slide.secondaryCta.href && tl(slide.secondaryCta.label, locale) ? slide.secondaryCta : null;

  return (
    <section
      ref={sectionRef}
      className="hero"
      data-zoom={settings.zoomEnabled && !reducedMotion ? "true" : "false"}
      aria-roledescription={count > 1 ? "carousel" : undefined}
      aria-label={t("label")}
      style={
        {
          "--kb-duration": `${duration + 4}s`,
          "--slide-duration": `${duration}s`,
        } as CSSProperties
      }
    >
      <div ref={bgRef} className="absolute inset-0 -z-20 will-change-transform">
        {slides.map((s, i) => (
          <div key={s.id} className="hero-slide" data-active={i === index ? "true" : "false"} aria-hidden={i !== index}>
            {loaded.has(i) && s.image && (
              <MediaImage media={s.image} locale={locale} alt="" fill priority={i === 0} sizes="100vw" />
            )}
          </div>
        ))}
      </div>
      <div className="hero-overlay -z-10" style={{ "--overlay": overlay } as CSSProperties} aria-hidden="true" />

      {settings.particlesEnabled && (
        <StarParticles
          color={settings.particleColor}
          density={settings.particleDensity}
          speed={settings.particleSpeed}
          className="pointer-events-none absolute inset-0 -z-[5] h-full w-full"
        />
      )}

      <div className="container-site relative flex min-h-[100svh] flex-col items-center justify-center pb-28 pt-[calc(var(--header-h)+var(--topbar-h))] text-center">
        <div key={slide.id} className="hero-anim flex max-w-4xl flex-col items-center" aria-live={count > 1 ? "polite" : undefined}>
          {eyebrow ? <p className="eyebrow center mb-6">{eyebrow}</p> : <span />}
          <h1 className="font-display text-[clamp(2.4rem,6.4vw,5.25rem)] font-bold leading-[1.15] text-white drop-shadow-[0_4px_30px_rgba(0,0,0,0.35)]">
            <HighlightText text={heading} />
          </h1>
          {description ? (
            <p className="mt-6 max-w-2xl text-[clamp(1rem,1.6vw,1.2rem)] leading-relaxed text-white/80">{description}</p>
          ) : (
            <span />
          )}
          {(primary || secondary) && (
            <div className="mt-10 flex flex-wrap items-center justify-center gap-4">
              {primary && (
                <CtaLink href={primary.href} className="btn btn-gold">
                  {tl(primary.label, locale)}
                  <ArrowRight className="btn-arrow size-4" aria-hidden="true" />
                </CtaLink>
              )}
              {secondary && (
                <CtaLink href={secondary.href} className="btn btn-outline-light">
                  {tl(secondary.label, locale)}
                </CtaLink>
              )}
            </div>
          )}
        </div>
      </div>

      <div className="absolute inset-x-0 bottom-0 z-10">
        <div className="container-site flex items-end justify-between pb-8">
          {count > 1 ? (
            <div className="flex items-center gap-4" role="group" aria-label={t("slides")}>
              <span className="font-display text-sm tabular-nums text-white/70" dir="ltr">
                {String(index + 1).padStart(2, "0")} <span className="text-white/30">/ {String(count).padStart(2, "0")}</span>
              </span>
              <div className="flex gap-2">
                {slides.map((s, i) => (
                  <button
                    key={s.id}
                    type="button"
                    onClick={() => goTo(i)}
                    aria-label={t("goToSlide", { number: i + 1 })}
                    aria-current={i === index ? "true" : undefined}
                    className="group relative h-8 w-10 sm:w-14"
                  >
                    <span className="absolute inset-x-0 top-1/2 h-[2px] -translate-y-1/2 bg-white/25" />
                    <span
                      className={cn("hero-progress absolute inset-x-0 top-1/2 h-[2px] -translate-y-1/2 overflow-hidden")}
                      data-active={i === index && !reducedMotion && !paused ? "true" : "false"}
                    >
                      <span className={cn("block h-full w-full bg-gold", i === index ? "" : "scale-x-0")} />
                    </span>
                  </button>
                ))}
              </div>
            </div>
          ) : (
            <span />
          )}
          <a
            href="#after-hero"
            className="scroll-cue hidden flex-col items-center gap-2 text-xs text-white/60 transition-colors hover:text-gold sm:flex"
          >
            <span className="block h-9 w-[22px] rounded-full border border-white/40 p-1">
              <span className="mx-auto block h-2 w-[3px] rounded-full bg-gold" />
            </span>
            {t("scroll")}
          </a>
          <span className="sm:hidden" />
        </div>
      </div>
    </section>
  );
}
