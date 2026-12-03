"use client";

import { Loader2, RotateCcw, Save } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { toast } from "sonner";

import { HeroScene } from "@/components/fx/hero-scene";
import { previewTheme } from "@/components/theme/theme-provider";
import { ThemePicker } from "@/components/theme/theme-picker";
import { actionErrorMessage } from "@/lib/action-error";
import { saveSiteAppearance } from "@/lib/actions/site-settings";
import { HERO_SCENES, type HeroSceneId } from "@/lib/hero-scenes";
import { THEMES, THEMES_CSS } from "@/lib/themes";
import { cn } from "@/lib/utils";

/**
 * Ustadhji's editor for the site's look: pick a theme (previewed live on this very page) and a hero animation
 * (previewed in the box), then "প্রকাশ করুন" — everybody sees it from then on.
 */
export function AppearanceEditor({ savedTheme, savedScene }: { savedTheme: string; savedScene: HeroSceneId }) {
  const router = useRouter();
  const [theme, setTheme] = useState(savedTheme);
  const [scene, setScene] = useState<HeroSceneId>(savedScene);
  const [pending, setPending] = useState(false);
  const dirty = theme !== savedTheme || scene !== savedScene;
  const themeName = THEMES.find((item) => item.id === theme)?.name ?? theme;

  function chooseTheme(id: string) {
    setTheme(id);
    previewTheme(id);
  }

  function revert() {
    setTheme(savedTheme);
    previewTheme(savedTheme);
    setScene(savedScene);
  }

  async function publish() {
    if (pending || !dirty) return;
    setPending(true);
    try {
      await saveSiteAppearance({ theme, heroScene: scene });
      toast.success("প্রকাশ হয়েছে — এখন থেকে সবাই এই চেহারা দেখবে।");
      router.refresh();
    } catch (error) {
      toast.error(actionErrorMessage(error, "সংরক্ষণ করা যায়নি।"));
    } finally {
      setPending(false);
    }
  }

  return (
    <div className="space-y-8">
      {/* CSS of every theme, only here, so choosing one previews instantly. */}
      <style dangerouslySetInnerHTML={{ __html: THEMES_CSS }} />

      <div className="sticky top-16 z-20 -mx-1 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-hairline bg-background/95 px-4 py-3 shadow-card backdrop-blur lg:top-[4.5rem]">
        <p className="min-w-0 text-sm">
          <span className="text-muted-foreground">নির্বাচিত: </span>
          <b>{themeName}</b>
          <span className="text-muted-foreground"> • </span>
          <b>{HERO_SCENES.find((item) => item.id === scene)?.name}</b>
          {dirty ? <span className="ml-2 rounded-md bg-warning/15 px-2 py-0.5 text-xs font-semibold text-warning">প্রকাশ হয়নি</span> : null}
        </p>
        <div className="flex gap-2">
          <button type="button" onClick={revert} disabled={!dirty || pending} className="inline-flex h-10 items-center gap-1.5 rounded-xl border border-hairline px-3 text-sm font-semibold transition hover:bg-muted disabled:opacity-40">
            <RotateCcw className="size-4" /> বাতিল
          </button>
          <button type="button" onClick={publish} disabled={!dirty || pending} className="inline-flex h-10 items-center gap-1.5 rounded-xl bg-active px-4 text-sm font-semibold text-on-active shadow-sm transition hover:brightness-110 disabled:opacity-50">
            {pending ? <Loader2 className="size-4 animate-spin" /> : <Save className="size-4" />} সবার জন্য প্রকাশ করুন
          </button>
        </div>
      </div>

      <section aria-labelledby="hero-scene-title" className="space-y-3">
        <div>
          <h3 id="hero-scene-title" className="text-sm font-bold">হিরো ব্যাকগ্রাউন্ড অ্যানিমেশন</h3>
          <p className="text-xs text-muted-foreground">হোম পেজের ওপরের অংশ ও লগইন পেজে দেখাবে। নিচের বাক্সে সরাসরি দেখুন।</p>
        </div>
        <div className="hero-surface relative h-52 rounded-xl border border-hairline sm:h-64">
          <HeroScene key={scene} id={scene} />
          <div className="relative flex h-full flex-col justify-end p-5">
            <p className="text-xl font-bold sm:text-2xl">হিসাব দিনের আগে <span className="text-gradient-gold">নিজের হিসাব নিন</span></p>
            <p className="text-sm text-on-hero-muted">{HERO_SCENES.find((item) => item.id === scene)?.note}</p>
          </div>
        </div>
        <div role="radiogroup" aria-label="হিরো অ্যানিমেশন" className="grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-4">
          {HERO_SCENES.map((item) => {
            const active = scene === item.id;
            return (
              <button key={item.id} type="button" role="radio" aria-checked={active} onClick={() => setScene(item.id)} className={cn("rounded-xl border p-3 text-left transition hover:-translate-y-0.5", active ? "border-primary bg-primary-soft ring-2 ring-primary/30" : "border-hairline bg-surface hover:border-border-strong")}>
                <span className="block text-sm font-bold">{item.name}</span>
                <span className="mt-0.5 block text-[11px] leading-4 text-muted-foreground">{item.note}</span>
              </button>
            );
          })}
        </div>
      </section>

      <section aria-labelledby="site-theme-title" className="space-y-3">
        <div>
          <h3 id="site-theme-title" className="text-sm font-bold">সাইটের থিম</h3>
          <p className="text-xs text-muted-foreground">বেছে নিলেই এই পেজে তাৎক্ষণিক দেখা যাবে। “প্রকাশ করুন” না চাপা পর্যন্ত অন্য কেউ দেখবে না।</p>
        </div>
        <ThemePicker value={theme} onChange={chooseTheme} />
      </section>
    </div>
  );
}
