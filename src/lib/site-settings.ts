import { unstable_cache } from "next/cache";

import { DEFAULT_HERO_SCENE, DEFAULT_SITE_THEME, HERO_SCENE_IDS, LEGACY_SCENE_MAP, type HeroSceneId } from "@/lib/hero-scenes";
import { prisma } from "@/lib/prisma";
import { THEME_IDS } from "@/lib/themes";

export type SiteSettings = { theme: string; heroScene: HeroSceneId };
export const SITE_SETTINGS_TAG = "site-settings";

const DEFAULTS: SiteSettings = { theme: DEFAULT_SITE_THEME, heroScene: DEFAULT_HERO_SCENE };

async function load(): Promise<SiteSettings> {
  try {
    const row = await prisma.siteSettings.findUnique({ where: { key: "site" }, select: { theme: true, heroScene: true } });
    const saved = row ? (LEGACY_SCENE_MAP[row.heroScene] ?? row.heroScene) : "";
    return {
      theme: row && THEME_IDS.has(row.theme) ? row.theme : DEFAULTS.theme,
      heroScene: HERO_SCENE_IDS.has(saved) ? (saved as HeroSceneId) : DEFAULTS.heroScene,
    };
  } catch {
    // Before the collection exists (or while the database is unreachable) the site simply uses the defaults.
    return DEFAULTS;
  }
}

/** The look Ustadhji chose for the whole site (cached across requests; refreshed when it is saved). */
export const getSiteSettings = unstable_cache(load, ["site-settings-v1"], { tags: [SITE_SETTINGS_TAG], revalidate: 300 });
