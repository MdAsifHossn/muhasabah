"use client";

import { Check } from "lucide-react";

import { GROUP_LABELS, THEMES, type ThemeGroup, type ThemeInfo } from "@/lib/themes";
import { cn } from "@/lib/utils";

const ORDER: ThemeGroup[] = ["mono", "dark", "light", "special"];

/** Hand-picked, well-balanced themes (strong text contrast, clear buttons) with a one-line reason each. */
const RECOMMENDED: { id: string; why: string }[] = [
  { id: "noor-dark", why: "ডিফল্ট — চোখে আরামদায়ক গাঢ় সবুজাভ নীল" },
  { id: "midnight-blue", why: "রাতে পড়ার জন্য সেরা, নীল ও সোনালি বাটন" },
  { id: "emerald-night", why: "পান্না সবুজ — ইসলামী পরিবেশের সাথে মানানসই" },
  { id: "noor-light", why: "দিনের আলোয় পরিষ্কার ও পেশাদার চেহারা" },
  { id: "sky-blue", why: "হালকা আকাশি — সতেজ ও আধুনিক" },
  { id: "ivory-sand", why: "বইয়ের পাতার মতো উষ্ণ, দীর্ঘ পাঠে আরাম" },
];

/** A tiny page mock in the theme's own colours. */
function Swatch({ theme }: { theme: ThemeInfo }) {
  const [bg, card, primary, accent] = theme.swatch;
  return (
    <span aria-hidden className="relative block h-16 overflow-hidden rounded-lg ring-1 ring-black/10" style={{ background: bg }}>
      <span className="absolute inset-x-2 top-2 h-5 rounded-md" style={{ background: card }} />
      <span className="absolute left-3 top-[1.05rem] h-1.5 w-8 rounded-full" style={{ background: primary }} />
      <span className="absolute bottom-2 left-2 h-4 w-10 rounded-md" style={{ background: accent }} />
      <span className="absolute bottom-2 left-14 h-4 w-4 rounded-full" style={{ background: primary }} />
      <span className="absolute bottom-2 right-2 h-4 w-6 rounded-md" style={{ background: card }} />
    </span>
  );
}

/** The theme gallery (Ustadhji only). Choosing previews it on this page; saving publishes it for everyone. */
export function ThemePicker({ value, onChange }: { value: string; onChange: (id: string) => void }) {
  return (
    <div className="space-y-7">
      <section aria-labelledby="theme-group-recommended" className="rounded-2xl border border-primary/25 bg-primary-soft/40 p-3 sm:p-4">
        <div className="mb-3 flex flex-wrap items-baseline justify-between gap-x-2">
          <h3 id="theme-group-recommended" className="text-sm font-bold">প্রস্তাবিত থিম</h3>
          <p className="text-xs text-muted-foreground">কম ঝুঁকির, সবচেয়ে ভারসাম্যপূর্ণ ছয়টি</p>
        </div>
        <div role="radiogroup" aria-label="প্রস্তাবিত থিম" className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
          {RECOMMENDED.map(({ id, why }) => {
            const item = THEMES.find((theme) => theme.id === id);
            if (!item) return null;
            const active = value === id;
            return (
              <button key={id} type="button" role="radio" aria-checked={active} onClick={() => onChange(id)} className={cn("rounded-xl border bg-surface p-2.5 text-left transition hover:-translate-y-0.5", active ? "border-primary ring-2 ring-primary/30" : "border-hairline hover:border-border-strong")}>
                <Swatch theme={item} />
                <span className="mt-2 flex items-center justify-between gap-1 px-0.5">
                  <span className="truncate text-sm font-semibold">{item.name}</span>
                  {active ? <Check className="size-4 shrink-0 text-primary" /> : null}
                </span>
                <span className="mt-0.5 block px-0.5 text-[11px] leading-4 text-muted-foreground">{why}</span>
              </button>
            );
          })}
        </div>
      </section>

      {ORDER.map((group) => {
        const items = THEMES.filter((item) => item.group === group);
        return (
          <section key={group} aria-labelledby={`theme-group-${group}`}>
            <div className="mb-3 flex flex-wrap items-baseline justify-between gap-x-2">
              <h3 id={`theme-group-${group}`} className="text-sm font-bold">{GROUP_LABELS[group].title}</h3>
              <p className="text-xs text-muted-foreground">{GROUP_LABELS[group].note}</p>
            </div>
            <div role="radiogroup" aria-label={GROUP_LABELS[group].title} className="grid grid-cols-2 gap-2.5 sm:grid-cols-3 lg:grid-cols-5">
              {items.map((item) => {
                const active = value === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    role="radio"
                    aria-checked={active}
                    onClick={() => onChange(item.id)}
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
