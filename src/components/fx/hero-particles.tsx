"use client";

import dynamic from "next/dynamic";

/** Code-split wrapper: the particle canvas (and GSAP) load after the page is interactive, only on the client. */
const ParticleField = dynamic(() => import("@/components/fx/particle-field").then((module) => module.ParticleField), { ssr: false });

export function HeroParticles({ className }: { className?: string }) {
  return <ParticleField className={className} />;
}
