"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useTranslations } from "next-intl";
import { ChevronLeft, ChevronRight, Expand, X } from "lucide-react";
import type { Locale } from "@/lib/constants";
import type { MediaDTO } from "@/lib/types";
import { cn } from "@/lib/utils";
import { MediaImage } from "./MediaImage";

export type LightboxItem = {
  id: string;
  image: MediaDTO;
  title?: string;
  caption?: string;
  badge?: string;
};

type Props = {
  items: LightboxItem[];
  locale: Locale;
  className?: string;
  /** Grid rhythm (serialisable so server components can choose it). */
  layout?: "uniform" | "mosaic" | "feature-first" | "gallery";
  sizes?: string;
};

/**
 * Accessible image gallery + lightbox built on the native <dialog> element
 * (focus trap, Escape and top-layer for free). Full-size images load only on open.
 */
const LAYOUTS: Record<NonNullable<Props["layout"]>, (i: number) => string> = {
  uniform: () => "",
  // 4-column rhythm that fills complete rows for 8 items: one 2×2 feature + one wide tile.
  mosaic: (i) => cn(i % 8 === 0 && "md:col-span-2 md:row-span-2", i % 8 === 5 && "md:col-span-2"),
  "feature-first": (i) => (i === 0 ? "col-span-2 row-span-2" : ""),
  gallery: (i) => (i % 6 === 0 ? "md:col-span-2 md:row-span-2" : ""),
};

export function LightboxGallery({ items, locale, className, layout = "uniform", sizes }: Props) {
  const t = useTranslations("public.lightbox");
  const dialogRef = useRef<HTMLDialogElement>(null);
  const [current, setCurrent] = useState<number | null>(null);
  const touchX = useRef<number | null>(null);
  const rtl = locale === "ar";

  const open = (i: number) => {
    setCurrent(i);
    dialogRef.current?.showModal();
  };
  const close = useCallback(() => dialogRef.current?.close(), []);
  const step = useCallback(
    (delta: number) => setCurrent((c) => (c === null ? c : (c + delta + items.length) % items.length)),
    [items.length],
  );

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    const onClose = () => setCurrent(null);
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "ArrowRight") step(rtl ? -1 : 1);
      if (e.key === "ArrowLeft") step(rtl ? 1 : -1);
    };
    dialog.addEventListener("close", onClose);
    dialog.addEventListener("keydown", onKey);
    return () => {
      dialog.removeEventListener("close", onClose);
      dialog.removeEventListener("keydown", onKey);
    };
  }, [step, rtl]);

  const item = current !== null ? items[current] : null;
  const Prev = rtl ? ChevronRight : ChevronLeft;
  const Next = rtl ? ChevronLeft : ChevronRight;

  return (
    <>
      <ul className={className}>
        {items.map((it, i) => (
          <li key={it.id} className={cn("relative", LAYOUTS[layout](i))} data-reveal>
            <button
              type="button"
              onClick={() => open(i)}
              className="corners corners-hover zoom-media group relative block h-full w-full overflow-hidden bg-ink text-start"
              aria-label={t("open", { title: it.title ?? "" })}
            >
              <MediaImage
                media={it.image}
                locale={locale}
                fill
                alt={it.title ?? ""}
                sizes={sizes ?? "(min-width: 1024px) 33vw, (min-width: 640px) 50vw, 100vw"}
                maxWidth={960}
              />
              <span className="absolute inset-0 bg-gradient-to-t from-ink/90 via-ink/10 to-transparent opacity-80 transition-opacity group-hover:opacity-100" />
              {it.badge && (
                <span className="absolute end-3 top-3 border border-white/30 bg-ink/60 px-2 py-0.5 text-[0.7rem] text-white/85 backdrop-blur">
                  {it.badge}
                </span>
              )}
              <span className="absolute inset-x-0 bottom-0 flex items-end justify-between gap-3 p-4">
                <span>
                  {it.title && <span className="block text-base font-bold text-white">{it.title}</span>}
                  {it.caption && <span className="mt-1 block text-xs text-white/65">{it.caption}</span>}
                </span>
                <Expand className="size-4 shrink-0 text-gold opacity-0 transition-opacity group-hover:opacity-100" aria-hidden="true" />
              </span>
            </button>
          </li>
        ))}
      </ul>

      <dialog
        ref={dialogRef}
        className="lightbox"
        aria-label={t("label")}
        onClick={(e) => {
          if (e.target === dialogRef.current) close();
        }}
      >
        {item && (
          <div
            className="flex h-full w-full flex-col"
            onTouchStart={(e) => (touchX.current = e.touches[0]?.clientX ?? null)}
            onTouchEnd={(e) => {
              if (touchX.current === null) return;
              const dx = (e.changedTouches[0]?.clientX ?? 0) - touchX.current;
              if (Math.abs(dx) > 50) step((dx < 0 ? 1 : -1) * (rtl ? -1 : 1));
              touchX.current = null;
            }}
          >
            <div className="flex items-center justify-between gap-4 p-4 text-sm text-white/70">
              <span className="tabular-nums" dir="ltr">
                {current! + 1} / {items.length}
              </span>
              <button
                type="button"
                onClick={close}
                className="inline-flex size-11 items-center justify-center border border-white/20 hover:border-gold hover:text-gold"
                aria-label={t("close")}
                autoFocus
              >
                <X className="size-5" />
              </button>
            </div>
            <div className="relative flex min-h-0 flex-1 items-center justify-center px-4 sm:px-20">
              <MediaImage
                key={item.id}
                media={item.image}
                locale={locale}
                alt={item.title ?? ""}
                sizes="100vw"
                priority
                imgClassName="max-h-[calc(100dvh-10rem)] w-auto max-w-full object-contain"
              />
              {items.length > 1 && (
                <>
                  <button
                    type="button"
                    onClick={() => step(-1)}
                    className="absolute start-2 top-1/2 inline-flex size-12 -translate-y-1/2 items-center justify-center bg-ink/70 text-white hover:text-gold sm:start-6"
                    aria-label={t("previous")}
                  >
                    <Prev className="size-6" />
                  </button>
                  <button
                    type="button"
                    onClick={() => step(1)}
                    className="absolute end-2 top-1/2 inline-flex size-12 -translate-y-1/2 items-center justify-center bg-ink/70 text-white hover:text-gold sm:end-6"
                    aria-label={t("next")}
                  >
                    <Next className="size-6" />
                  </button>
                </>
              )}
            </div>
            <div className="min-h-16 p-4 text-center">
              {item.title && <p className="text-lg font-bold text-white">{item.title}</p>}
              {item.caption && <p className="mt-1 text-sm text-white/60">{item.caption}</p>}
            </div>
          </div>
        )}
      </dialog>
    </>
  );
}
