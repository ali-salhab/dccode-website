"use client";

import { useEffect, useRef, useState } from "react";

/**
 * Animated counter. The final value is server-rendered (correct without JS
 * and for crawlers); the animation only runs when the number scrolls in.
 */
export function CountUp({ value, locale, duration = 1800 }: { value: number; locale: string; duration?: number }) {
  const ref = useRef<HTMLSpanElement>(null);
  const fmt = new Intl.NumberFormat(locale === "ar" ? "ar-SY" : "en-US");
  const [display, setDisplay] = useState(() => fmt.format(value));

  useEffect(() => {
    const el = ref.current;
    if (!el || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const rect = el.getBoundingClientRect();
    if (rect.top < window.innerHeight && rect.bottom > 0) return; // already visible: keep the final number
    const format = new Intl.NumberFormat(locale === "ar" ? "ar-SY" : "en-US");
    setDisplay(format.format(0));
    let raf = 0;
    const io = new IntersectionObserver(
      ([entry]) => {
        if (!entry?.isIntersecting) return;
        io.disconnect();
        const start = performance.now();
        const tick = (now: number) => {
          const p = Math.min((now - start) / duration, 1);
          const eased = 1 - Math.pow(1 - p, 3);
          setDisplay(format.format(Math.round(value * eased)));
          if (p < 1) raf = requestAnimationFrame(tick);
        };
        raf = requestAnimationFrame(tick);
      },
      { threshold: 0.4 },
    );
    io.observe(el);
    return () => {
      io.disconnect();
      cancelAnimationFrame(raf);
    };
  }, [value, locale, duration]);

  return (
    <span ref={ref} className="tabular-nums">
      {display}
    </span>
  );
}
