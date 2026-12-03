"use client";

import dynamic from "next/dynamic";

import type { HeroSceneId } from "@/lib/hero-scenes";

/** Code-split: the scene bundle (and GSAP) load after the page is interactive and only when a scene is chosen. */
const Scenes = dynamic(() => import("@/components/fx/scenes").then((module) => module.SceneByName), { ssr: false });

/** Put inside a `relative` hero; paints the animated background Ustadhji picked ("none" paints nothing). */
export function HeroScene({ id }: { id: HeroSceneId }) {
  if (id === "none") return null;
  return <Scenes id={id} />;
}
