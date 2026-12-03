/**
 * Site themes: 2 black & white (flat, no gradient) + 15 dark + 15 light + 10 special = 42. Ustadhji picks ONE for the whole site.
 *
 * Each theme is only a handful of colours. The full token set (cards, borders, muted text, soft tints,
 * hero gradient, page wash …) is derived from them with CSS `color-mix`, so every theme is consistent
 * and the generated CSS stays small. The two "noor" defaults use the base tokens in globals.css as they are.
 */
export type ThemeMode = "light" | "dark";
export type ThemeGroup = "mono" | "dark" | "light" | "special";

type Spec = {
  id: string;
  name: string;
  mode: ThemeMode;
  group: ThemeGroup;
  /** Page background, card surface, brand colour, second (gold-slot) accent. */
  bg: string;
  card: string;
  primary: string;
  accent: string;
  /** Text colour; defaults to near-white / near-black by mode. */
  fg?: string;
  /** Text on the brand colour; defaults to white (light) / near-black (dark). */
  onPrimary?: string;
  /** Selected toggle / tab fill + its text (white-on-colour by default). */
  active?: string;
  activeFg?: string;
  /** Greyscale everything except danger (the black & white theme). */
  mono?: boolean;
};

const SPECS: Spec[] = [
  /* ── black & white: flat colours, no gradients anywhere ── */
  { id: "mono-dark", name: "ব্ল্যাক — সম্পূর্ণ কালো", mode: "dark", group: "mono", bg: "#000000", card: "#050505", primary: "#ffffff", accent: "#bdbdbd", fg: "#f5f5f5", onPrimary: "#000000", active: "#ffffff", activeFg: "#000000", mono: true },
  { id: "mono-light", name: "হোয়াইট — সম্পূর্ণ সাদা", mode: "light", group: "mono", bg: "#ffffff", card: "#ffffff", primary: "#0a0a0a", accent: "#4a4a4a", fg: "#0a0a0a", onPrimary: "#ffffff", mono: true },

  /* ── dark (15; the first is the default look) ── */
  { id: "noor-dark", name: "নূর (ডিফল্ট)", mode: "dark", group: "dark", bg: "#0a1a1c", card: "#102427", primary: "#5fc4c0", accent: "#f4f1ea" },
  { id: "midnight-blue", name: "মধ্যরাতের নীল", mode: "dark", group: "dark", bg: "#0b1020", card: "#121a30", primary: "#6ea8ff", accent: "#f2c96b" },
  { id: "emerald-night", name: "পান্না রাত", mode: "dark", group: "dark", bg: "#07130f", card: "#0d1f19", primary: "#3ddc97", accent: "#e8c468" },
  { id: "royal-purple", name: "রাজকীয় বেগুনি", mode: "dark", group: "dark", bg: "#120b1f", card: "#1b1230", primary: "#b794f6", accent: "#f6c177" },
  { id: "crimson-night", name: "রক্তিম রাত", mode: "dark", group: "dark", bg: "#1a0b0f", card: "#261319", primary: "#ff6b81", accent: "#f4c06a" },
  { id: "amber-dusk", name: "সন্ধ্যার অ্যাম্বার", mode: "dark", group: "dark", bg: "#17110a", card: "#231a10", primary: "#ffb347", accent: "#7fd6c2" },
  { id: "ocean-deep", name: "গভীর সাগর", mode: "dark", group: "dark", bg: "#061a24", card: "#0b2735", primary: "#38bdf8", accent: "#fbbf24" },
  { id: "forest-night", name: "বনের রাত", mode: "dark", group: "dark", bg: "#0a140b", card: "#111f13", primary: "#7bd88f", accent: "#e6c86e" },
  { id: "rose-noir", name: "গোলাপি নোয়ার", mode: "dark", group: "dark", bg: "#1a0d17", card: "#26141f", primary: "#f472b6", accent: "#fcd34d" },
  { id: "slate-steel", name: "ইস্পাত ধূসর", mode: "dark", group: "dark", bg: "#0f1216", card: "#171c22", primary: "#8aa4c8", accent: "#e2b55a" },
  { id: "copper-dark", name: "তামার আভা", mode: "dark", group: "dark", bg: "#160e0a", card: "#22150f", primary: "#e8946a", accent: "#8bd3c7" },
  { id: "teal-coral", name: "টিল ও প্রবাল", mode: "dark", group: "dark", bg: "#071a1a", card: "#0d2a2a", primary: "#2dd4bf", accent: "#ff8f70" },
  { id: "indigo-gold", name: "ইন্ডিগো ও সোনা", mode: "dark", group: "dark", bg: "#0c0f26", card: "#141a3a", primary: "#818cf8", accent: "#fbbf24" },
  { id: "mocha", name: "মোকা", mode: "dark", group: "dark", bg: "#14100d", card: "#1f1813", primary: "#d4a373", accent: "#a3c9a8" },
  { id: "aurora", name: "অরোরা", mode: "dark", group: "dark", bg: "#08121c", card: "#0f1d2b", primary: "#5eead4", accent: "#c084fc" },

  /* ── light (15; the first is the default look) ── */
  { id: "noor-light", name: "নূর (ডিফল্ট)", mode: "light", group: "light", bg: "#eef5f2", card: "#ffffff", primary: "#0f5257", accent: "#a5761a" },
  { id: "ivory-sand", name: "হাতির দাঁত ও বালি", mode: "light", group: "light", bg: "#f8f3e8", card: "#fffdf8", primary: "#7c4a12", accent: "#1f7a6d" },
  { id: "sky-blue", name: "আকাশি", mode: "light", group: "light", bg: "#eef5fc", card: "#ffffff", primary: "#1d5fb8", accent: "#e0912f" },
  { id: "rose-petal", name: "গোলাপ পাপড়ি", mode: "light", group: "light", bg: "#fdf0f3", card: "#ffffff", primary: "#b8324f", accent: "#3a8f7e" },
  { id: "lavender", name: "ল্যাভেন্ডার", mode: "light", group: "light", bg: "#f3effb", card: "#ffffff", primary: "#6a44c2", accent: "#d89a2b" },
  { id: "mint-fresh", name: "পুদিনা সতেজ", mode: "light", group: "light", bg: "#eaf7f0", card: "#ffffff", primary: "#17795a", accent: "#d6862a" },
  { id: "peach", name: "পীচ", mode: "light", group: "light", bg: "#fff1e8", card: "#ffffff", primary: "#c2562a", accent: "#2b7f8f" },
  { id: "lemon-zest", name: "লেবুর রস", mode: "light", group: "light", bg: "#fbf9e6", card: "#fffef5", primary: "#6d7a12", accent: "#b5562b" },
  { id: "ocean-mist", name: "সাগর কুয়াশা", mode: "light", group: "light", bg: "#eaf3f6", card: "#ffffff", primary: "#0e6b8a", accent: "#c25b3a" },
  { id: "sunrise", name: "সূর্যোদয়", mode: "light", group: "light", bg: "#fff4e0", card: "#fffaf0", primary: "#b8560f", accent: "#2a6f97" },
  { id: "lilac-rose", name: "লিলাক গোলাপ", mode: "light", group: "light", bg: "#f8eef7", card: "#ffffff", primary: "#9d2f7f", accent: "#2f8f6f" },
  { id: "pistachio", name: "পেস্তা", mode: "light", group: "light", bg: "#f1f6e4", card: "#fdfff6", primary: "#4f7a1f", accent: "#b8651f" },
  { id: "denim", name: "ডেনিম", mode: "light", group: "light", bg: "#eef1f7", card: "#ffffff", primary: "#2f4a8a", accent: "#d18b2a" },
  { id: "sand-dune", name: "বালিয়াড়ি", mode: "light", group: "light", bg: "#f6efe4", card: "#fffbf3", primary: "#9a6b2f", accent: "#2a7a6a" },
  { id: "cherry-blossom", name: "চেরি ফুল", mode: "light", group: "light", bg: "#fdf2f5", card: "#ffffff", primary: "#c23a63", accent: "#5a7fb8" },

  /* ── special (10) ── */
  { id: "desert-gold", name: "মরুর সোনা", mode: "dark", group: "special", bg: "#1a1408", card: "#271d0c", primary: "#f5c04a", accent: "#e07b5a" },
  { id: "neon-cyber", name: "নিয়ন সাইবার", mode: "dark", group: "special", bg: "#070712", card: "#101024", primary: "#00e5ff", accent: "#ff2bd6" },
  { id: "oasis", name: "মরুদ্যান", mode: "light", group: "special", bg: "#f2efe0", card: "#fffdf2", primary: "#1b6b4a", accent: "#d4932a" },
  { id: "royal-navy", name: "রয়্যাল নেভি", mode: "dark", group: "special", bg: "#060d1f", card: "#0d1830", primary: "#d9b45a", accent: "#4aa3ff", onPrimary: "#1a1305" },
  { id: "dusk", name: "গোধূলি", mode: "dark", group: "special", bg: "#140c1c", card: "#20132b", primary: "#ff8a5c", accent: "#c77dff" },
  { id: "ice", name: "বরফ নীল", mode: "light", group: "special", bg: "#f0f8ff", card: "#ffffff", primary: "#0b5fa5", accent: "#7b61ff" },
  { id: "moonlight", name: "চন্দ্রালোক", mode: "dark", group: "special", bg: "#0e1218", card: "#171d26", primary: "#cbd5e1", accent: "#fcd34d", onPrimary: "#0b1016" },
  { id: "ink-paper", name: "কাঠ ও কালি", mode: "light", group: "special", bg: "#f4f1ea", card: "#fffdf8", primary: "#2b2b2b", accent: "#b3402a" },
  { id: "lava", name: "লাভা", mode: "dark", group: "special", bg: "#140808", card: "#211010", primary: "#ff5a36", accent: "#ffc247" },
  { id: "spring", name: "বসন্ত", mode: "light", group: "special", bg: "#f1faf0", card: "#ffffff", primary: "#2e8b3a", accent: "#e0689b" },
];

export const THEMES = SPECS.map((spec) => ({ id: spec.id, name: spec.name, mode: spec.mode, group: spec.group, swatch: [spec.bg, spec.card, spec.primary, spec.accent] as const }));
export type ThemeInfo = (typeof THEMES)[number];

export const DEFAULT_DARK = "noor-dark";
export const DEFAULT_LIGHT = "noor-light";
export const THEME_IDS = new Set(SPECS.map((spec) => spec.id));
export const themeMode = (id: string): ThemeMode => SPECS.find((spec) => spec.id === id)?.mode ?? "dark";

export const GROUP_LABELS: Record<ThemeGroup, { title: string; note: string }> = {
  mono: { title: "ব্ল্যাক অ্যান্ড হোয়াইট", note: "সম্পূর্ণ কালো ও সম্পূর্ণ সাদা — গ্রেডিয়েন্ট ছাড়া" },
  dark: { title: "ডার্ক থিম", note: "রাতে পড়ার জন্য — ১৫টি" },
  light: { title: "লাইট থিম", note: "দিনের আলোয় — ১৫টি" },
  special: { title: "বিশেষ থিম", note: "আলাদা মেজাজের ১০টি" },
};

/**
 * CSS for every non-default theme, in three small parts so the inlined stylesheet stays tiny:
 *  1. per theme: only its input colours (+ optional selected-fill override, greyscale extras for B&W);
 *  2. one shared block for all dark themes and one for all light themes that derives every other token
 *     (soft tints, borders, muted text, hero gradient, page wash …) from those inputs with color-mix.
 * The two "noor" defaults use the base tokens in globals.css untouched.
 */
/** Readable text colour for a solid fill (WCAG-style relative luminance of a #rrggbb colour). */
function inkOn(hex: string) {
  const [r, g, b] = [1, 3, 5].map((i) => {
    const c = parseInt(hex.slice(i, i + 2), 16) / 255;
    return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b > 0.32 ? "#1b1405" : "#ffffff";
}

function inputs(spec: Spec) {
  const dark = spec.mode === "dark";
  const lines = [
    `--background:${spec.bg}`,
    `--foreground:${spec.fg ?? (dark ? "#e8eef0" : "#14202a")}`,
    `--card:${spec.card}`,
    `--primary:${spec.primary}`,
    `--primary-foreground:${spec.onPrimary ?? (dark ? "#04121a" : "#ffffff")}`,
    `--gold:${spec.accent}`,
    `--cta-fg:${inkOn(spec.accent)}`,
  ];
  if (spec.active) lines.push(`--active-bg:${spec.active}`);
  if (spec.activeFg) lines.push(`--active-fg:${spec.activeFg}`);
  if (spec.mono) {
    // Everything greyscale except danger (a forbidden-time warning must stay recognisable); hero + page are FLAT.
    const greys = dark ? ["#ffffff", "#e6e6e6", "#d0d0d0", "#bdbdbd", "#a8a8a8", "#f0f0f0", "#cfcfcf", "#e0e0e0", "#b5b5b5"] : ["#0a0a0a", "#222222", "#333333", "#444444", "#555555", "#1a1a1a", "#3a3a3a", "#2a2a2a", "#4d4d4d"];
    ["salah", "jumuah", "quran", "dhikr", "sunnah", "character", "service", "discipline", "reading"].forEach((key, index) => lines.push(`--cat-${key}:${greys[index]}`));
    const soft = dark ? "#1a1a1a" : "#f0f0f0";
    const ink = dark ? "#e0e0e0" : "#222222";
    lines.push(`--success:${ink}`, `--success-soft:${soft}`, `--info:${ink}`, `--info-soft:${soft}`, `--warning:${ink}`, `--warning-soft:${soft}`, `--female:${ink}`, `--female-soft:${soft}`);
    const hero = dark ? "#101010" : "#0a0a0a";
    lines.push(dark ? "--logo-1:#7a7a7a;--logo-2:#4a4a4a;--logo-3:#262626" : "--logo-1:#3a3a3a;--logo-2:#161616;--logo-3:#000000");
    lines.push(`--hero-1:${hero}`, `--hero-2:${hero}`, `--hero-3:${hero}`, "--page-gradient:none");
  }
  return `html[data-theme="${spec.id}"][data-theme]{${lines.join(";")}}`;
}

function derived(mode: ThemeMode) {
  const dark = mode === "dark";
  const lines = [
    `--card-foreground:var(--foreground)`,
    `--popover:color-mix(in srgb, var(--card) 93%, var(--foreground) 7%)`,
    `--popover-foreground:var(--foreground)`,
    `--primary-hover:color-mix(in srgb, var(--primary) 84%, ${dark ? "#fff" : "#000"})`,
    `--primary-soft:color-mix(in srgb, var(--primary) ${dark ? 18 : 12}%, var(--card))`,
    `--primary-soft-foreground:color-mix(in srgb, var(--primary) ${dark ? 70 : 82}%, ${dark ? "#fff" : "#000"})`,
    `--active:var(--active-bg, ${dark ? "color-mix(in srgb, var(--primary) 58%, #000)" : "var(--primary)"})`,
    `--active-foreground:var(--active-fg, #fff)`,
    `--secondary:color-mix(in srgb, var(--foreground) 7%, var(--background))`,
    `--secondary-foreground:var(--foreground)`,
    `--muted:color-mix(in srgb, var(--foreground) ${dark ? 4 : 5}%, var(--background))`,
    `--muted-foreground:color-mix(in srgb, var(--foreground) 64%, var(--background))`,
    `--subtle-foreground:color-mix(in srgb, var(--foreground) 44%, var(--background))`,
    `--accent:color-mix(in srgb, var(--primary) ${dark ? 14 : 10}%, var(--background))`,
    `--accent-foreground:var(--primary-soft-foreground)`,
    `--cta-from:color-mix(in srgb, var(--gold) 70%, #fff)`,
    `--cta-to:var(--gold)`,
    `--cta-glow:color-mix(in srgb, var(--gold) 70%, transparent)`,
    `--logo-1:${dark ? "color-mix(in srgb, var(--primary) 68%, #000)" : "color-mix(in srgb, var(--primary) 82%, #fff)"}`,
    `--logo-2:${dark ? "color-mix(in srgb, var(--primary) 50%, #000)" : "var(--primary)"}`,
    `--logo-3:${dark ? "color-mix(in srgb, var(--primary) 28%, #000)" : "color-mix(in srgb, var(--primary) 55%, #000)"}`,
    `--gold-soft:color-mix(in srgb, var(--gold) ${dark ? 15 : 16}%, var(--card))`,
    `--gold-foreground:color-mix(in srgb, var(--gold) 72%, ${dark ? "#fff" : "#000"})`,
    `--border:color-mix(in srgb, var(--foreground) ${dark ? 14 : 11}%, var(--background))`,
    `--border-strong:color-mix(in srgb, var(--foreground) ${dark ? 24 : 20}%, var(--background))`,
    `--input:color-mix(in srgb, var(--foreground) ${dark ? 26 : 22}%, var(--background))`,
    `--ring:var(--primary)`,
    `--hero-1:color-mix(in srgb, var(--primary) ${dark ? 26 : 70}%, #04080c)`,
    `--hero-2:color-mix(in srgb, var(--primary) ${dark ? 42 : 82}%, #04080c)`,
    `--hero-3:color-mix(in srgb, var(--primary) ${dark ? 58 : 94}%, ${dark ? "#04080c" : "#fff"})`,
    `--on-hero:#f6f8f6`,
    `--on-hero-muted:color-mix(in srgb, #fff 72%, var(--hero-2))`,
    `--reader-paper:color-mix(in srgb, var(--card) 70%, var(--background))`,
    `--page-gradient:radial-gradient(110% 55% at 50% -8%, color-mix(in srgb, var(--primary) ${dark ? 16 : 11}%, transparent) 0%, transparent 70%), linear-gradient(180deg, color-mix(in srgb, var(--primary) ${dark ? 4 : 3}%, var(--background)) 0%, var(--background) 100%)`,
    `color-scheme:${mode}`,
  ];
  const scope = 'html[data-theme]:not([data-theme^="noor-"])';
  return `${dark ? "html.dark" : "html:not(.dark)"}${scope.slice(4)}{${lines.join(";")}}`;
}

/** CSS for ONE theme (what every page ships): shared derivations + that theme's colours. Empty for the noor defaults. */
export function themeCssFor(id: string) {
  const spec = SPECS.find((item) => item.id === id);
  if (!spec || spec.id.startsWith("noor-")) return "";
  return [derived(spec.mode), inputs(spec)].join("\n");
}

/** CSS for every theme (≈10 KB) — only the Ustadhji appearance editor loads this, for live previews. */
export const THEMES_CSS = [derived("dark"), derived("light"), ...SPECS.filter((spec) => !spec.id.startsWith("noor-")).map(inputs)].join("\n");

/** Where a visitor's own (this-device-only) theme choice is kept. Absent = follow the theme Ustadhji set for the site. */
export const THEME_STORAGE_KEY = "muhasabah-theme";

/**
 * Runs in <head> before first paint: if this device has its own theme, apply it (no flash). Kept tiny —
 * the id→mode map is the only data it needs, since every theme's CSS ships with the page.
 */
export const EARLY_THEME_SCRIPT = `(function(){try{var m=${JSON.stringify(Object.fromEntries(SPECS.map((spec) => [spec.id, spec.mode === "dark" ? 1 : 0])))};var t=localStorage.getItem(${JSON.stringify(THEME_STORAGE_KEY)});if(t&&t in m){var r=document.documentElement;r.setAttribute("data-theme",t);r.classList.toggle("dark",m[t]===1);r.style.colorScheme=m[t]===1?"dark":"light"}}catch(e){}})();`;
