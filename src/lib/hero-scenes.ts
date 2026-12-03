/** Page-wide animated backgrounds Ustadhji can choose from (all follow the theme colours; shown to every visitor). */
export const BACKGROUNDS = [
  { id: "soft", name: "নরম আভা", note: "থিমের রঙের নরম আলো ধীরে ভেসে বেড়ায়" },
  { id: "aurora", name: "রঙের ঢেউ", note: "থিমের দুই-তিনটি রঙ মিশে ধীরে বদলায়" },
  { id: "stars", name: "তারা", note: "নরম আভার সাথে মিটমিট করা কয়েকটি তারা" },
  { id: "particles", name: "আলোর কণা", note: "কয়েকটি ভাসমান আলো, মাউসের দিকে আসে" },
  { id: "none", name: "স্থির গ্রেডিয়েন্ট", note: "কোনো নড়াচড়া নেই" },
] as const;

export type BackgroundId = (typeof BACKGROUNDS)[number]["id"];
export const BACKGROUND_IDS = new Set<string>(BACKGROUNDS.map((item) => item.id));
export const DEFAULT_BACKGROUND: BackgroundId = "soft";
export const DEFAULT_SITE_THEME = "noor-dark";
