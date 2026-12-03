"use client";

import { Check, Monitor } from "lucide-react";

import { useTheme } from "@/components/theme/theme-provider";
import { GROUP_LABELS, THEMES, type ThemeGroup, type ThemeInfo } from "@/lib/themes";
import { cn } from "@/lib/utils";

const ORDER: ThemeGroup[] = ["mono", "dark", "light", "special"];

/** A tiny page mock in the theme's own colours. */
function Swatch({ theme }: { theme: ThemeInfo }) {
  const [bg, card, primary, accent] = theme.swatch;
  return (
    <span aria-hidden className="relative block h-16 overflow-hidden rounded-lg ring-1 ring-black/10" style={{ background: bg }}>
      <span className="absolute inset-x-2 top-2 h-5 rounded-md" style={{ background: card }} />
      <span className="absolute left-3 top-[1.05rem] h-1.5 w-8 rounded-full" style={{ background: primary }} />
      <span className="absolute bottom-2 left-2 h-4 w-10 rounded-md" style={{ background: primary }} />
      <span className="absolute bottom-2 left-14 h-4 w-4 rounded-full" style={{ background: accent }} />
      <span className="absolute bottom-2 right-2 h-4 w-6 rounded-md" style={{ background: card }} />
    </span>
  );
}

/** The whole theme gallery (settings page). Choosing applies instantly, site-wide, and is remembered on this device. */
export function ThemePicker() {
  const { theme, themeId, setTheme } = useTheme();
  const auto = theme === "auto";
  return (
    <div className="space-y-7">
      <button
        type="button"
        role="radio"
        aria-checked={auto}
        onClick={() => setTheme("auto")}
        className={cn("flex w-full items-center gap-3 rounded-xl border p-3 text-left transition", auto ? "border-primary bg-primary-soft" : "border-hairline bg-surface hover:border-border-strong")}
      >
        <span className="grid size-10 shrink-0 place-items-center rounded-lg bg-muted text-muted-foreground">
          <Monitor className="size-5" />
        </span>
        <span className="min-w-0 flex-1">
          <span className="block text-sm font-bold">ডিভাইস অনুযায়ী (অটো)</span>
          <span className="block text-xs text-muted-foreground">ফোন/কম্পিউটার লাইট বা ডার্ক হলে সাইটও সেভাবে বদলায়</span>
        </span>
        {auto ? <Check className="size-5 text-primary" /> : null}
      </button>

      {ORDER.map((group) => {
        const items = THEMES.filter((item) => item.group === group);
        return (
          <section key={group} aria-labelledby={`theme-group-${group}`}>
            <div className="mb-3 flex items-baseline justify-between gap-2">
              <h3 id={`theme-group-${group}`} className="text-sm font-bold">{GROUP_LABELS[group].title}</h3>
              <p className="text-xs text-muted-foreground">{GROUP_LABELS[group].note}</p>
            </div>
            <div role="radiogroup" aria-label={GROUP_LABELS[group].title} className="grid grid-cols-2 gap-2.5 sm:grid-cols-3 lg:grid-cols-5">
              {items.map((item) => {
                const active = !auto && themeId === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    role="radio"
                    aria-checked={active}
                    onClick={() => setTheme(item.id)}
                    className={cn("group rounded-xl border p-2 text-left transition hover:-translate-y-0.5", active ? "border-primary ring-2 ring-primary/30" : "border-hairline hover:border-border-strong")}
                  >
                    <Swatch theme={item} />
                    <span className="mt-2 flex items-center justify-between gap-1 px-0.5">
                      <span className="truncate text-xs font-semibold">{item.name}</span>
                      {active ? <Check className="size-3.5 shrink-0 text-primary" /> : null}
                    </span>
                  </button>
                );
              })}
            </div>
          </section>
        );
      })}
    </div>
  );
}
