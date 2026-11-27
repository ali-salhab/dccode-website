"use client";

import { useEffect } from "react";
import { usePathname } from "next/navigation";

/**
 * Adds a subtle fade-up to elements marked with `data-reveal` as they enter
 * the viewport. Content is fully visible without JavaScript; elements already
 * on screen are revealed immediately to avoid any flash.
 */
export function RevealObserver() {
  const pathname = usePathname();

  useEffect(() => {
    if (!("IntersectionObserver" in window)) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    const root = document.documentElement;
    const elements = Array.from(document.querySelectorAll<HTMLElement>("[data-reveal]:not([data-revealed])"));
    const vh = window.innerHeight;
    for (const el of elements) {
      const rect = el.getBoundingClientRect();
      if (rect.top < vh * 0.95) el.dataset.revealed = "";
    }
    // Data attributes (not classes) so React hydration never sees a mismatch.
    root.dataset.reveal = "on";

    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            (entry.target as HTMLElement).dataset.revealed = "";
            observer.unobserve(entry.target);
          }
        }
      },
      { rootMargin: "0px 0px -8% 0px", threshold: 0.08 },
    );
    for (const el of elements) if (!("revealed" in el.dataset)) observer.observe(el);
    return () => observer.disconnect();
  }, [pathname]);

  return null;
}
