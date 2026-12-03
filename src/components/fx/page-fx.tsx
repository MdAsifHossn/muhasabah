"use client";

import dynamic from "next/dynamic";
import { useEffect, useState } from "react";

import type { BackgroundId } from "@/lib/hero-scenes";

const ParticleField = dynamic(() => import("@/components/fx/particle-field").then((m) => m.ParticleField), { ssr: false });

const EVENT = "site-bg-preview";

/** Live preview for the editor: switches the page-wide background on this device only (nothing is saved). */
export function previewBackground(id: BackgroundId) {
  document.documentElement.setAttribute("data-bg", id);
  window.dispatchEvent(new CustomEvent(EVENT, { detail: id }));
}

/**
 * Page-wide background layer for every page: pure-CSS drifting glows (set through `html[data-bg]`), plus an optional
 * quiet starfield or particle field. Everything follows the theme colours; B&W themes show none of it.
 */
export function PageFx({ id }: { id: BackgroundId }) {
  const [current, setCurrent] = useState<BackgroundId>(id);

  useEffect(() => {
    setCurrent(id);
  }, [id]);

  useEffect(() => {
    const onPreview = (event: Event) => setCurrent((event as CustomEvent<BackgroundId>).detail);
    window.addEventListener(EVENT, onPreview);
    return () => window.removeEventListener(EVENT, onPreview);
  }, []);

  if (current === "stars") return <div aria-hidden className="fx-stars" />;
  if (current === "particles") {
    return (
      <div aria-hidden className="pointer-events-none fixed inset-0 -z-10">
        <ParticleField />
      </div>
    );
  }
  return null;
}
