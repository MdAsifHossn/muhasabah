/** Hero background scenes Ustadhji can choose from (shown to every visitor). `none` = plain theme colour. */
export const HERO_SCENES = [
  { id: "night-desert", name: "মরুর রাত", note: "চাঁদের আলোয় বালিয়াড়ি, দূরে উটের কাফেলা, তারাভরা আকাশ" },
  { id: "milky-way", name: "ছায়াপথ", note: "পাহাড়ের ওপর ছায়াপথ, ঝিকিমিকি তারা ও উল্কা" },
  { id: "twilight-mosque", name: "গোধূলির মসজিদ", note: "সূর্যাস্তের আকাশে গম্বুজ-মিনার ও জ্বলে ওঠা আলো" },
  { id: "aurora", name: "অরোরা", note: "রাতের আকাশে সবুজ-বেগুনি আলোর ঢেউ" },
  { id: "ocean", name: "চাঁদনি সাগর", note: "সাগরের ঢেউয়ে চাঁদের আলোর ঝিলিক" },
  { id: "golden-light", name: "সোনালি আলো", note: "ওপর থেকে নামা আলোর রেখা ও ভাসমান ধুলিকণা" },
  { id: "particles", name: "আলোর কণা", note: "ভাসমান আলো, রেখায় জোড়া, মাউসের দিকে আসে" },
  { id: "none", name: "কোনো অ্যানিমেশন নয়", note: "শুধু থিমের গ্রেডিয়েন্ট" },
] as const;

export type HeroSceneId = (typeof HERO_SCENES)[number]["id"];
export const HERO_SCENE_IDS = new Set<string>(HERO_SCENES.map((scene) => scene.id));
export const DEFAULT_HERO_SCENE: HeroSceneId = "night-desert";
export const DEFAULT_SITE_THEME = "noor-dark";

/** Ids saved by the first (cartoon) version map onto the new scenes. */
export const LEGACY_SCENE_MAP: Record<string, HeroSceneId> = {
  caravan: "night-desert",
  stars: "milky-way",
  mosque: "twilight-mosque",
  quran: "golden-light",
  lanterns: "golden-light",
  letters: "golden-light",
  geometry: "particles",
  waves: "ocean",
};
