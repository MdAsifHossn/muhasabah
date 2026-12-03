"use client";

import { useEffect, useRef, type ReactNode } from "react";

/**
 * GSAP entrance for the elements marked `data-reveal` inside it: they rise and fade in with a stagger.
 * - `onScroll` (default): plays when the block first scrolls into view; `false`: plays right away (hero).
 * - Children are hidden by CSS (.fx-pending) until this runs, and shown instantly if GSAP is unavailable,
 *   if the visitor prefers reduced motion, or after a safety timeout — content never stays invisible.
 */
export function Reveal({ children, className = "", onScroll = true, stagger = 0.07, delay = 0 }: { children: ReactNode; className?: string; onScroll?: boolean; stagger?: number; delay?: number }) {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const root = ref.current;
    if (!root) return;
    const show = () => root.classList.remove("fx-pending");
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      show();
      return;
    }

    let disposed = false;
    let observer: IntersectionObserver | undefined;
    const safety = window.setTimeout(show, 2500);

    void import("gsap").then(({ gsap }) => {
      if (disposed) return;
      const items = Array.from(root.querySelectorAll<HTMLElement>("[data-reveal]"));
      const run = () => {
        window.clearTimeout(safety);
        gsap.fromTo(items, { autoAlpha: 0, y: 22 }, { autoAlpha: 1, y: 0, duration: 0.7, ease: "power3.out", stagger, delay, clearProps: "transform,opacity,visibility", onStart: show });
      };
      // GSAP owns the initial state from here on.
      gsap.set(items, { autoAlpha: 0, y: 22 });
      show();
      if (!onScroll) return run();
      observer = new IntersectionObserver(
        ([entry]) => {
          if (!entry.isIntersecting) return;
          observer?.disconnect();
          run();
        },
        { rootMargin: "0px 0px -8% 0px", threshold: 0.12 },
      );
      observer.observe(root);
    });

    return () => {
      disposed = true;
      window.clearTimeout(safety);
      observer?.disconnect();
    };
  }, [onScroll, stagger, delay]);

  return (
    <div ref={ref} className={`fx-pending ${className}`}>
      {children}
    </div>
  );
}
