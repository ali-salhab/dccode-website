"use client";

import { useEffect, useRef } from "react";

type Props = {
  /** Base particle colour (hex). A share of particles is rendered white. */
  color?: string;
  /** 0–100: relative density. */
  density?: number;
  /** 0.1–3: drift speed multiplier. */
  speed?: number;
  className?: string;
};

type Particle = {
  x: number;
  y: number;
  r: number;
  vx: number;
  vy: number;
  alpha: number;
  twinkle: number;
  phase: number;
  kind: 0 | 1 | 2; // 0 gold dust, 1 white star, 2 soft glow
};

function hexToRgb(hex: string): [number, number, number] {
  const m = /^#?([0-9a-f]{6})$/i.exec(hex);
  if (!m) return [201, 166, 107];
  const n = parseInt(m[1]!, 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

/** Pre-renders a soft radial sprite once; drawing sprites is far cheaper than shadowBlur. */
function makeSprite(size: number, [r, g, b]: [number, number, number], glow: boolean): HTMLCanvasElement {
  const c = document.createElement("canvas");
  c.width = c.height = size;
  const ctx = c.getContext("2d")!;
  const grad = ctx.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
  if (glow) {
    grad.addColorStop(0, `rgba(${r},${g},${b},0.55)`);
    grad.addColorStop(0.25, `rgba(${r},${g},${b},0.18)`);
    grad.addColorStop(1, `rgba(${r},${g},${b},0)`);
  } else {
    grad.addColorStop(0, `rgba(255,255,255,1)`);
    grad.addColorStop(0.18, `rgba(${r},${g},${b},0.95)`);
    grad.addColorStop(0.5, `rgba(${r},${g},${b},0.25)`);
    grad.addColorStop(1, `rgba(${r},${g},${b},0)`);
  }
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);
  return c;
}

/**
 * Lightweight canvas particle field (floating gold dust and twinkling stars).
 * One canvas element, sprite blitting, adaptive density, paused off-screen or
 * when the tab is hidden, static when the user prefers reduced motion.
 */
export function StarParticles({ color = "#C9A66B", density = 55, speed = 1, className }: Props) {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d", { alpha: true });
    if (!ctx) return;

    const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const nav = navigator as Navigator & { deviceMemory?: number; connection?: { saveData?: boolean } };
    const lowPower =
      (nav.hardwareConcurrency ?? 8) <= 4 || (nav.deviceMemory ?? 8) <= 4 || Boolean(nav.connection?.saveData);
    const small = window.matchMedia("(max-width: 768px)").matches;
    const dpr = Math.min(window.devicePixelRatio || 1, lowPower || small ? 1.5 : 2);
    const frameInterval = lowPower ? 1000 / 30 : 0;
    const speedFactor = Math.min(Math.max(speed, 0.1), 3);

    const rgb = hexToRgb(color);
    const sprites = [makeSprite(64, rgb, false), makeSprite(64, [255, 250, 240], false), makeSprite(128, rgb, true)];

    let width = 0;
    let height = 0;
    let particles: Particle[] = [];

    const populate = () => {
      const area = (width * height) / 1_000_000;
      const perMegapixel = 30 + Math.min(Math.max(density, 0), 100) * 2.4;
      let count = Math.round(area * perMegapixel * (small ? 0.6 : 1) * (lowPower ? 0.6 : 1));
      count = Math.min(Math.max(count, density > 0 ? 12 : 0), 420);
      particles = Array.from({ length: count }, () => {
        const roll = Math.random();
        const kind: Particle["kind"] = roll < 0.06 ? 2 : roll < 0.3 ? 1 : 0;
        return {
          x: Math.random() * width,
          y: Math.random() * height,
          r: kind === 2 ? 1.6 + Math.random() * 2 : 0.35 + Math.pow(Math.random(), 2.2) * 1.9,
          vx: (Math.random() - 0.5) * 0.12,
          vy: -(0.02 + Math.random() * 0.14),
          alpha: kind === 2 ? 0.25 + Math.random() * 0.3 : 0.3 + Math.random() * 0.65,
          twinkle: 0.4 + Math.random() * 1.8,
          phase: Math.random() * Math.PI * 2,
          kind,
        };
      });
    };

    const resize = () => {
      const rect = canvas.getBoundingClientRect();
      width = Math.max(1, rect.width);
      height = Math.max(1, rect.height);
      canvas.width = Math.round(width * dpr);
      canvas.height = Math.round(height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      populate();
      if (!running) draw(performance.now(), 0);
    };

    const draw = (time: number, dt: number) => {
      ctx.clearRect(0, 0, width, height);
      ctx.globalCompositeOperation = "lighter";
      for (const p of particles) {
        if (dt > 0) {
          p.x += p.vx * speedFactor * dt;
          p.y += p.vy * speedFactor * dt;
          if (p.y < -10) p.y = height + 10;
          if (p.x < -10) p.x = width + 10;
          else if (p.x > width + 10) p.x = -10;
        }
        const tw = 0.55 + 0.45 * Math.sin(time * 0.001 * p.twinkle + p.phase);
        ctx.globalAlpha = p.alpha * (p.kind === 2 ? 0.7 + 0.3 * tw : tw);
        const size = p.kind === 2 ? p.r * 16 : p.r * 5;
        ctx.drawImage(sprites[p.kind]!, p.x - size / 2, p.y - size / 2, size, size);
      }
      ctx.globalAlpha = 1;
      ctx.globalCompositeOperation = "source-over";
    };

    let raf = 0;
    let running = false;
    let last = 0;
    let lastDraw = 0;
    let visible = true;
    let pageVisible = document.visibilityState === "visible";

    const loop = (time: number) => {
      if (!running) return;
      raf = requestAnimationFrame(loop);
      if (frameInterval && time - lastDraw < frameInterval) return;
      const dt = last ? Math.min((time - last) / 16.67, 3) : 1;
      last = time;
      lastDraw = time;
      draw(time, dt);
    };

    const update = () => {
      const shouldRun = !reduceMotion && visible && pageVisible;
      if (shouldRun && !running) {
        running = true;
        last = 0;
        raf = requestAnimationFrame(loop);
      } else if (!shouldRun && running) {
        running = false;
        cancelAnimationFrame(raf);
      }
    };

    const io = new IntersectionObserver(
      ([entry]) => {
        visible = Boolean(entry?.isIntersecting);
        update();
      },
      { threshold: 0 },
    );
    io.observe(canvas);

    const onVisibility = () => {
      pageVisible = document.visibilityState === "visible";
      update();
    };
    document.addEventListener("visibilitychange", onVisibility);

    let resizeTimer = 0;
    const ro = new ResizeObserver(() => {
      window.clearTimeout(resizeTimer);
      resizeTimer = window.setTimeout(resize, 120);
    });
    ro.observe(canvas);

    resize();
    update();

    return () => {
      running = false;
      cancelAnimationFrame(raf);
      window.clearTimeout(resizeTimer);
      io.disconnect();
      ro.disconnect();
      document.removeEventListener("visibilitychange", onVisibility);
    };
  }, [color, density, speed]);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className={className ?? "pointer-events-none absolute inset-0 h-full w-full"}
    />
  );
}
