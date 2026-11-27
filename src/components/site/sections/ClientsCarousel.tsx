"use client";

import useEmblaCarousel from "embla-carousel-react";
import Autoplay from "embla-carousel-autoplay";
import type { Locale } from "@/lib/constants";
import { tl } from "@/lib/i18n-utils";
import type { ClientDTO } from "@/lib/types";
import { MediaImage } from "../MediaImage";

function Tile({ client, locale }: { client: ClientDTO; locale: Locale }) {
  const name = tl(client.name, locale);
  const img = client.logo ? (
    <MediaImage
      media={client.logo}
      locale={locale}
      alt={name}
      sizes="200px"
      maxWidth={480}
      placeholder={false}
      imgClassName="max-h-16 w-auto max-w-[160px] object-contain"
    />
  ) : (
    <span className="text-lg font-bold text-ink/60">{name}</span>
  );
  return (
    <div className="logo-tile flex h-28 items-center justify-center border border-ink/10 bg-white px-6">
      {client.url ? (
        <a href={client.url} target="_blank" rel="noopener noreferrer" aria-label={name}>
          {img}
        </a>
      ) : (
        img
      )}
    </div>
  );
}

export function ClientsCarousel({ clients, locale }: { clients: ClientDTO[]; locale: Locale }) {
  const reduce = typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const [ref] = useEmblaCarousel(
    { loop: true, align: "start", direction: locale === "ar" ? "rtl" : "ltr", dragFree: true },
    reduce ? [] : [Autoplay({ delay: 2800, stopOnInteraction: false, stopOnMouseEnter: true })],
  );

  if (clients.length <= 5) {
    return (
      <ul className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-5">
        {clients.map((c) => (
          <li key={c.id}>
            <Tile client={c} locale={locale} />
          </li>
        ))}
      </ul>
    );
  }

  return (
    <div className="overflow-hidden" ref={ref} dir={locale === "ar" ? "rtl" : "ltr"}>
      <ul className="flex">
        {clients.map((c) => (
          <li key={c.id} className="min-w-0 shrink-0 grow-0 basis-1/2 pe-4 sm:basis-1/3 lg:basis-1/5">
            <Tile client={c} locale={locale} />
          </li>
        ))}
      </ul>
    </div>
  );
}
