"use client";

import { useEffect, useRef } from "react";

type Dot = { x: number; y: number; vx: number; vy: number; r: number; tint: 0 | 1; twinkle: number };

/**
 * Floating light particles joined by faint lines (a quiet "constellation"), drawn on one canvas with GSAP's ticker.
 * Cheap by design: ≤70 dots, 2x DPR cap, paused while the tab is hidden or the hero is off-screen,
 * a single still frame for `prefers-reduced-motion`. GSAP is loaded lazily so it never blocks first paint.
 * Colours follow the active theme (`--gold` / `--primary` / `--on-hero`).
 */
export function ParticleField({ className = "" }: { className?: string }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    const host = canvas?.parentElement;
    const context = canvas?.getContext("2d");
    if (!canvas || !host || !context) return;

    let disposed = false;
    let cleanup: (() => void) | undefined;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    void import("gsap").then(({ gsap }) => {
      if (disposed) return;
      let width = 0;
      let height = 0;
      let dots: Dot[] = [];
      let visible = true;
      let colors = { gold: "255,214,120", primary: "120,220,210", line: "255,255,255" };
      const pointer = { x: -999, y: -999 };

      const toRgb = (value: string, fallback: string) => {
        const probe = document.createElement("canvas").getContext("2d");
        if (!probe || !value) return fallback;
        probe.fillStyle = "#000";
        probe.fillStyle = value.trim();
        const hex = probe.fillStyle;
        if (typeof hex !== "string" || !hex.startsWith("#")) return fallback;
        const n = parseInt(hex.slice(1), 16);
        return `${(n >> 16) & 255},${(n >> 8) & 255},${n & 255}`;
      };
      const readColors = () => {
        const style = getComputedStyle(document.documentElement);
        colors = { gold: toRgb(style.getPropertyValue("--gold"), colors.gold), primary: toRgb(style.getPropertyValue("--primary"), colors.primary), line: "255,255,255" };
      };

      const resize = () => {
        const rect = host.getBoundingClientRect();
        const dpr = Math.min(window.devicePixelRatio || 1, 2);
        width = Math.max(1, rect.width);
        height = Math.max(1, rect.height);
        canvas.width = Math.round(width * dpr);
        canvas.height = Math.round(height * dpr);
        context.setTransform(dpr, 0, 0, dpr, 0, 0);
        const count = Math.round(Math.min(70, Math.max(22, (width * height) / 15000)));
        dots = Array.from({ length: count }, () => ({
          x: Math.random() * width,
          y: Math.random() * height,
          vx: (Math.random() - 0.5) * 0.22,
          vy: (Math.random() - 0.5) * 0.22,
          r: 0.8 + Math.random() * 1.9,
          tint: Math.random() < 0.55 ? 0 : 1,
          twinkle: Math.random() * Math.PI * 2,
        }));
      };

      const LINK = 118;
      const draw = (time: number, step: boolean) => {
        context.clearRect(0, 0, width, height);
        for (const dot of dots) {
          if (step) {
            dot.x += dot.vx;
            dot.y += dot.vy;
            // gentle pull towards the pointer
            const dx = pointer.x - dot.x;
            const dy = pointer.y - dot.y;
            const dist = Math.hypot(dx, dy);
            if (dist < 140 && dist > 1) {
              dot.x += (dx / dist) * 0.35;
              dot.y += (dy / dist) * 0.35;
            }
            if (dot.x < -10) dot.x = width + 10;
            else if (dot.x > width + 10) dot.x = -10;
            if (dot.y < -10) dot.y = height + 10;
            else if (dot.y > height + 10) dot.y = -10;
          }
          const alpha = 0.35 + 0.35 * Math.sin(time * 1.4 + dot.twinkle);
          context.beginPath();
          context.fillStyle = `rgba(${dot.tint ? colors.primary : colors.gold},${alpha.toFixed(3)})`;
          context.arc(dot.x, dot.y, dot.r, 0, Math.PI * 2);
          context.fill();
        }
        context.lineWidth = 0.6;
        for (let i = 0; i < dots.length; i += 1) {
          for (let j = i + 1; j < dots.length; j += 1) {
            const dx = dots[i].x - dots[j].x;
            const dy = dots[i].y - dots[j].y;
            const d2 = dx * dx + dy * dy;
            if (d2 < LINK * LINK) {
              context.strokeStyle = `rgba(${colors.line},${(0.13 * (1 - Math.sqrt(d2) / LINK)).toFixed(3)})`;
              context.beginPath();
              context.moveTo(dots[i].x, dots[i].y);
              context.lineTo(dots[j].x, dots[j].y);
              context.stroke();
            }
          }
        }
      };

      readColors();
      resize();
      const observer = new ResizeObserver(resize);
      observer.observe(host);
      const themeWatcher = new MutationObserver(readColors);
      themeWatcher.observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme"] });

      if (reduced) {
        draw(0, false);
        cleanup = () => {
          observer.disconnect();
          themeWatcher.disconnect();
        };
        return;
      }

      const onPointer = (event: PointerEvent) => {
        const rect = host.getBoundingClientRect();
        pointer.x = event.clientX - rect.left;
        pointer.y = event.clientY - rect.top;
      };
      const onLeave = () => {
        pointer.x = pointer.y = -999;
      };
      host.addEventListener("pointermove", onPointer, { passive: true });
      host.addEventListener("pointerleave", onLeave);

      const io = new IntersectionObserver(([entry]) => {
        visible = entry.isIntersecting;
      });
      io.observe(host);

      const tick = (time: number) => {
        if (visible && !document.hidden) draw(time, true);
      };
      gsap.ticker.add(tick);
      // The canvas fades in (GSAP) once the first frame is ready.
      gsap.fromTo(canvas, { opacity: 0 }, { opacity: 1, duration: 1.4, ease: "power2.out" });

      cleanup = () => {
        gsap.ticker.remove(tick);
        gsap.killTweensOf(canvas);
        io.disconnect();
        observer.disconnect();
        themeWatcher.disconnect();
        host.removeEventListener("pointermove", onPointer);
        host.removeEventListener("pointerleave", onLeave);
      };
    });

    return () => {
      disposed = true;
      cleanup?.();
    };
  }, []);

  return <canvas ref={canvasRef} aria-hidden="true" className={`pointer-events-none absolute inset-0 -z-[1] size-full ${className}`} />;
}
