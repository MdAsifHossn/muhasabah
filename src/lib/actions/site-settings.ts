"use server";

import { revalidatePath, revalidateTag } from "next/cache";

import { actionError } from "@/lib/action-error";
import { HERO_SCENE_IDS } from "@/lib/hero-scenes";
import { requireAdmin } from "@/lib/permissions";
import { prisma } from "@/lib/prisma";
import { SITE_SETTINGS_TAG } from "@/lib/site-settings";
import { THEME_IDS } from "@/lib/themes";

/** Ustadhji publishes the theme + hero animation every visitor will see. */
export async function saveSiteAppearance(input: { theme: string; heroScene: string }) {
  const session = await requireAdmin();
  if (!THEME_IDS.has(input.theme)) throw actionError(400, "থিমটি সঠিক নয়।");
  if (!HERO_SCENE_IDS.has(input.heroScene)) throw actionError(400, "হিরো অ্যানিমেশনটি সঠিক নয়।");
  await prisma.siteSettings.upsert({
    where: { key: "site" },
    create: { key: "site", theme: input.theme, heroScene: input.heroScene, updatedById: session.user.id },
    update: { theme: input.theme, heroScene: input.heroScene, updatedById: session.user.id },
  });
  revalidateTag(SITE_SETTINGS_TAG, { expire: 0 });
  revalidatePath("/", "layout");
}
