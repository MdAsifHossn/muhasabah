import { unstable_cache } from "next/cache";

import { BACKGROUND_IDS, DEFAULT_BACKGROUND, DEFAULT_SITE_THEME, type BackgroundId } from "@/lib/hero-scenes";
import { prisma } from "@/lib/prisma";
import { THEME_IDS } from "@/lib/themes";

export type SiteSettings = { theme: string; background: BackgroundId };
export const SITE_SETTINGS_TAG = "site-settings";

const DEFAULTS: SiteSettings = { theme: DEFAULT_SITE_THEME, background: DEFAULT_BACKGROUND };

async function load(): Promise<SiteSettings> {
  try {
    const row = await prisma.siteSettings.findUnique({ where: { key: "site" }, select: { theme: true, heroScene: true } });
    const saved = row?.heroScene ?? "";
    return {
      theme: row && THEME_IDS.has(row.theme) ? row.theme : DEFAULTS.theme,
      background: BACKGROUND_IDS.has(saved) ? (saved as BackgroundId) : DEFAULTS.background,
    };
  } catch {
    // Before the collection exists (or while the database is unreachable) the site simply uses the defaults.
    return DEFAULTS;
  }
}

/** The look Ustadhji chose for the whole site (cached across requests; refreshed when it is saved). */
export const getSiteSettings = unstable_cache(load, ["site-settings-v2"], { tags: [SITE_SETTINGS_TAG], revalidate: 300 });
