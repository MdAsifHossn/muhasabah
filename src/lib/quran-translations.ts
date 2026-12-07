/**
 * Bangla translations the reader can show (same list as the Android app).
 * "bn.bengali" (মুহিউদ্দীন খান) is the default; the others come from quran.com / alquran.cloud through /api/quran.
 */
export type QuranTranslation = { id: string; name: string; by: string };

export const DEFAULT_TRANSLATION = "bn.bengali";

export const QURAN_TRANSLATIONS: QuranTranslation[] = [
  { id: DEFAULT_TRANSLATION, name: "মুহিউদ্দীন খান", by: "মাআরেফুল কুরআন (সবচেয়ে প্রচলিত)" },
  { id: "qc.213", name: "ড. আবু বকর মুহাম্মাদ যাকারিয়া", by: "বাদশাহ ফাহাদ কুরআন মুদ্রণ কমপ্লেক্স" },
  { id: "qc.161", name: "তাইসীরুল কুরআন", by: "তাওহীদ পাবলিকেশন্স" },
  { id: "qc.163", name: "শাইখ মুজিবুর রহমান", by: "দারুস সালাম" },
  { id: "qc.162", name: "রাওয়াইউল বায়ান", by: "বায়ান ফাউন্ডেশন" },
  { id: "bn.hoque", name: "জহুরুল হক", by: "" },
];

export function isTranslationId(value: string | null | undefined): value is string {
  return !!value && QURAN_TRANSLATIONS.some((item) => item.id === value);
}
