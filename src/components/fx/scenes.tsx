"use client";

import { GlScene } from "@/components/fx/gl-scene";
import { ParticleField } from "@/components/fx/particle-field";
import type { HeroSceneId } from "@/lib/hero-scenes";
import type { ShaderSceneId } from "@/lib/shaders";

/** Maps the chosen hero scene to its renderer. Shader scenes fall back to the plain theme gradient on any failure. */
export function SceneByName({ id }: { id: HeroSceneId }) {
  if (id === "none") return null;
  if (id === "particles") return <ParticleField className="absolute inset-0" />;
  return <GlScene id={id as ShaderSceneId} />;
}
