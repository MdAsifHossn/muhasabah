import { AmalAudience, AmalCategory, AmalInputType, type PrismaClient, Weekday } from "@prisma/client";

/**
 * The system (default) Amal list, in display order.
 *
 * Men and women get separate prayer amals:
 * - পুরুষ: প্রতি ওয়াক্তে জামাতের সাথে তাকবীরে উলা
 * - নারী : প্রতি ওয়াক্তের নামাজ আউয়াল ওয়াক্তে (ঘরে) আদায়
 * Friday-only amals live in the জুমা category with `specificDay: FRIDAY`.
 *
 * `legacy` lists older titles so an existing row is updated in place (its
 * history keeps pointing at the same id) instead of being duplicated.
 */
export type CatalogItem = {
  /**
   * Fixed id of this amal, stored on its row as `catalogKey`. The sync finds the row by it, so a name changed in the
   * admin panel stays and never makes a second copy. Never change or reuse a key.
   */
  key: string;
  /** Name for a new row only; an existing row keeps the name set in the admin panel. */
  titleBn: string;
  legacy?: string[];
  category: AmalCategory;
  inputType?: AmalInputType;
  targetValue?: number;
  unit?: string;
  points?: number;
  genderScope?: AmalAudience;
  specificDay?: Weekday;
  /** Not applicable on a মাসিক day (prayer, fasting, tilawat). */
  exemptOnPeriod?: boolean;
  description?: string;
};

const { MALE, FEMALE } = AmalAudience;
const salah = (key: string, titleBn: string, extra: Partial<CatalogItem> = {}): CatalogItem => ({ key, titleBn, category: AmalCategory.SALAH, exemptOnPeriod: true, ...extra });

export const AMAL_CATALOG: CatalogItem[] = [
  // ── ফজর ──
  salah("fajr-sunnah", "ফজরের সুন্নাত"),
  salah("fajr-takbir", "ফজর — তাকবীরে উলা", { legacy: ["ফজর — জামাতের সাথে তাকবীরে উলা", "ফজরের তাকবীরে উলা"], genderScope: MALE }),
  salah("fajr-awwal", "ফজর — আউয়াল ওয়াক্তে আদায়", { genderScope: FEMALE }),
  salah("fajr-kursi", "ফজরের পর আয়াতুল কুরসী ও ৩ তাসবীহ", { legacy: ["ফজরের পর আয়াতুল কুরসী ও তিন তাসবীহ"] }),
  salah("ishraq", "ইশরাকের নামাজ"),
  // ── যুহর ──
  salah("zuhr-sunnah-before", "যুহরের আগের সুন্নাত", { legacy: ["যুহরের আগের ও পরের সুন্নাত"] }),
  salah("zuhr-takbir", "যুহর — তাকবীরে উলা", { legacy: ["যুহর — জামাতের সাথে তাকবীরে উলা", "যুহরের তাকবীরে উলা"], genderScope: MALE }),
  salah("zuhr-awwal", "যুহর — আউয়াল ওয়াক্তে আদায়", { genderScope: FEMALE }),
  salah("zuhr-kursi", "যুহরের পর আয়াতুল কুরসী ও ৩ তাসবীহ", { legacy: ["যুহরের পর আয়াতুল কুরসী ও তিন তাসবীহ"] }),
  salah("zuhr-sunnah-after", "যুহরের পরের সুন্নাত"),
  // ── আসর ──
  salah("asr-takbir", "আসর — তাকবীরে উলা", { legacy: ["আসর — জামাতের সাথে তাকবীরে উলা", "আসরের তাকবীরে উলা"], genderScope: MALE }),
  salah("asr-awwal", "আসর — আউয়াল ওয়াক্তে আদায়", { genderScope: FEMALE }),
  salah("asr-kursi", "আসরের পর আয়াতুল কুরসী ও ৩ তাসবীহ", { legacy: ["আসরের পর আয়াতুল কুরসী ও তিন তাসবীহ"] }),
  // ── মাগরিব ──
  salah("maghrib-takbir", "মাগরিব — তাকবীরে উলা", { legacy: ["মাগরিব — জামাতের সাথে তাকবীরে উলা", "মাগরিবের তাকবীরে উলা"], genderScope: MALE }),
  salah("maghrib-awwal", "মাগরিব — আউয়াল ওয়াক্তে আদায়", { genderScope: FEMALE }),
  salah("maghrib-kursi", "মাগরিবের পর আয়াতুল কুরসী ও ৩ তাসবীহ", { legacy: ["মাগরিবের পর আয়াতুল কুরসী ও তিন তাসবীহ"] }),
  salah("maghrib-sunnah", "মাগরিবের সুন্নাত"),
  // ── ইশা ──
  salah("isha-takbir", "ইশা — তাকবীরে উলা", { legacy: ["ইশা — জামাতের সাথে তাকবীরে উলা", "ইশার তাকবীরে উলা"], genderScope: MALE }),
  salah("isha-awwal", "ইশা — আউয়াল ওয়াক্তে আদায়", { genderScope: FEMALE }),
  salah("isha-kursi", "ইশার পর আয়াতুল কুরসী ও ৩ তাসবীহ", { legacy: ["ইশার পর আয়াতুল কুরসী ও তিন তাসবীহ"] }),
  salah("isha-sunnah", "ইশার সুন্নাত", { legacy: ["ইশার সুন্নাত ও বিতর"] }),
  salah("witr", "বিতরের নামাজ"),
  salah("tahajjud", "তাহাজ্জুদ"),

  // ── জুমার বিশেষ আমল (শুধু শুক্রবার) ──
  { key: "jumuah-ghusl", titleBn: "জুমার দিনের গোসল, পরিচ্ছন্নতা ও সুগন্ধি", category: AmalCategory.JUMUAH, specificDay: Weekday.FRIDAY, genderScope: MALE },
  { key: "jumuah-early", titleBn: "আগেভাগে মসজিদে গিয়ে জুমা আদায়", legacy: ["আগেভাগে মসজিদে গিয়ে জুমার নামাজ আদায়"], category: AmalCategory.JUMUAH, specificDay: Weekday.FRIDAY, genderScope: MALE, points: 2 },
  { key: "jumuah-khutbah", titleBn: "মনোযোগ দিয়ে খুতবা শোনা", category: AmalCategory.JUMUAH, specificDay: Weekday.FRIDAY, genderScope: MALE },
  { key: "jumuah-kahf", titleBn: "সূরা কাহাফ তিলাওয়াত", legacy: ["শুক্রবার সূরা কাহাফের তিলাওয়াত"], category: AmalCategory.JUMUAH, specificDay: Weekday.FRIDAY, points: 2, exemptOnPeriod: true },
  { key: "jumuah-durud", titleBn: "দরূদ শরীফ পাঠ", legacy: ["বেশি বেশি দরূদ শরীফ পাঠ"], category: AmalCategory.JUMUAH, specificDay: Weekday.FRIDAY, inputType: AmalInputType.COUNT, targetValue: 100, unit: "বার", points: 2 },
  { key: "jumuah-dua", titleBn: "আসর থেকে মাগরিব পর্যন্ত দোয়ায় মশগুল থাকা", category: AmalCategory.JUMUAH, specificDay: Weekday.FRIDAY },

  // ── নফল রোজা — শুধু সুন্নাত রোজার দিনে দেখায় (সোম/বৃহস্পতি, আরাফা, আশুরা, আইয়ামে বীজ, শাওয়াল);
  //    নিয়মটি src/lib/amal-rules.ts-এ, key "nafl-roza" দিয়ে চেনা হয়। ──
  { key: "nafl-roza", titleBn: "নফল রোজা", legacy: ["সোমবারের নফল রোজা", "বৃহস্পতিবারের নফল রোজা", "আজকের নফল রোজা (সোম/বৃহস্পতি/আইয়ামে বীজ)"], category: AmalCategory.SUNNAH, points: 3, exemptOnPeriod: true },

  // ── কুরআন ──
  { key: "quran-tilawat", titleBn: "কুরআন তিলাওয়াত", legacy: ["আধা ঘণ্টার অধিক কুরআন তিলাওয়াত"], category: AmalCategory.QURAN, inputType: AmalInputType.MINUTES, targetValue: 30, unit: "মিনিট", points: 2, exemptOnPeriod: true },
  { key: "quran-tarjama", titleBn: "কুরআনের তরজমা পাঠ", legacy: ["তরজমা পাঠের পরিমাণ"], category: AmalCategory.QURAN, inputType: AmalInputType.AYAT, targetValue: 10, unit: "আয়াত", points: 2 },

  // ── যিকির ও দোয়া ──
  { key: "morning-evening-zikr", titleBn: "সকাল-সন্ধ্যার মাসনুন যিকির", category: AmalCategory.DHIKR },
  { key: "munajat", titleBn: "আল্লাহর কাছে মুনাজাত ও দোয়া", legacy: ["অধিক মুনাজাত করা"], category: AmalCategory.DHIKR },
  { key: "fixed-zikr", titleBn: "নির্ধারিত যিকির", legacy: ["প্রতিদিন ৭০০ বার নির্ধারিত যিকির"], category: AmalCategory.DHIKR, inputType: AmalInputType.COUNT, targetValue: 700, unit: "বার", points: 2 },

  // ── সুন্নাহ ──
  // টিক দেওয়া যায়, অথবা কতবার মিসওয়াক করেছেন লেখা যায় (src/lib/amal-tick.ts); একবার করলেই পূর্ণ। আগের টিক টিকই থাকে (migrateAmalData)।
  { key: "miswak", titleBn: "অজুর আগে মিসওয়াক করা", legacy: ["প্রত্যেক অজুর পূর্বে মিসওয়াক করা"], category: AmalCategory.SUNNAH, inputType: AmalInputType.COUNT, targetValue: 1, unit: "বার" },
  { key: "masnun-dua", titleBn: "দৈনন্দিন কাজে মাসনুন দোয়া পড়া", legacy: ["প্রত্যেক কাজে মাসনুন দুয়ার আমল"], category: AmalCategory.SUNNAH },

  // ── আত্মসংযম ──
  { key: "purdah", titleBn: "শরয়ী পর্দা রক্ষা করা", category: AmalCategory.SELF_DISCIPLINE, genderScope: FEMALE },
  { key: "guard-gaze", titleBn: "দৃষ্টির হেফাজত করা", legacy: ["পাপে দৃষ্টি না দেওয়া"], category: AmalCategory.SELF_DISCIPLINE },
  { key: "mobile", titleBn: "অপ্রয়োজনে মোবাইল না চালানো", legacy: ["মোবাইলের অপ্রয়োজনীয় ব্যবহার থেকে বিরত থাকা", "অতিরিক্ত মোবাইল ব্যবহার না করা"], category: AmalCategory.SELF_DISCIPLINE },

  // ── আখলাক ──
  // আগে একটাই আমল ছিল "গীবত ও অনর্থক কথা থেকে বিরত থাকা" — এখন দুটো। আগের জমা দেওয়া দিনে দুটোতেই টিক (migrateAmalData)।
  { key: "no-gibot", titleBn: "গীবত থেকে বিরত থাকা", legacy: ["গীবত ও অনর্থক কথা থেকে বিরত থাকা", "কারও গীবত বা অপ্রয়োজনীয় কথা না বলা"], category: AmalCategory.CHARACTER },
  { key: "no-idle-talk", titleBn: "অনর্থক কথা থেকে বিরত থাকা", category: AmalCategory.CHARACTER },
  { key: "anger", titleBn: "রাগ নিয়ন্ত্রণে রাখা", legacy: ["রাগ প্রকাশ না করা"], category: AmalCategory.CHARACTER },
  { key: "family", titleBn: "পরিবারের সাথে ভালো ব্যবহার", category: AmalCategory.CHARACTER },
  { key: "relatives", titleBn: "আত্মীয়দের খোঁজ নেওয়া", category: AmalCategory.CHARACTER },

  // ── খেদমত ──
  { key: "service", titleBn: "মানুষের উপকার ও খেদমত করা", legacy: ["কারও উপকার / খেদমত / সেবা করা"], category: AmalCategory.SERVICE },
  { key: "housework", titleBn: "ঘরের কাজে সহযোগিতা করা", legacy: ["ঘরের কাজে সাহায্য করা"], category: AmalCategory.SERVICE },

  // ── অধ্যয়ন ──
  { key: "dini-boi", titleBn: "দ্বীনি বই পাঠ", legacy: ["দ্বীনি বই পাঠের পরিমাণ"], category: AmalCategory.READING, inputType: AmalInputType.PAGES, targetValue: 10, unit: "পৃষ্ঠা", points: 2 },
];

/**
 * System amals removed from the list for good (Ustadhji's decision): the rows
 * are deleted. Old answers that pointed at them are simply ignored by reports.
 * - সেহরি / ইফতার: a নফল রোজার দিন needs only the রোজা itself.
 */
const REMOVED_TITLES = ["সময়মতো সুন্নাত অনুযায়ী সেহরি গ্রহণ", "দোয়ার সাথে সময়মতো ইফতার পালন"];

/**
 * Old system items that the catalog replaced by a renamed entry (old title → new title). Empty now: renames live in `legacy`.
 * Do NOT map a current catalog title back to an older one here — the sync would rename the row back.
 */
const RENAMED_LEGACY: Record<string, string> = {};

/**
 * Idempotently brings the system amal list in line with the catalog.
 * - Each catalog amal is found by its fixed key (`catalogKey` on the row). A row without a key yet (lists made before
 *   keys existed) is found once by its title / legacy titles and gets the key. If there is no system row but Ustadhji
 *   made one with the same title, that row is ADOPTED instead of creating a second copy.
 * - The NAME and POINTS of an existing row are never changed: what was set in the admin panel stays. Category, type,
 *   target, audience, day and order go back to the catalog's values.
 * - `isActive` of an existing row is never changed (an amal Ustadhji switched off stays off; it is hidden everywhere).
 * - A second row for the same amal is deleted if no entry used it, otherwise switched off.
 */
export async function syncAmalCatalog(prisma: PrismaClient) {
  let created = 0;
  let updated = 0;
  let removed = 0;
  // Bengali has two encodings for য় / ড় / ঢ় (precomposed vs. base + nukta), so
  // titles are compared after NFC normalisation — never by raw string equality.
  const norm = (value: string) => value.normalize("NFC").trim();
  // (MongoDB: `createdById: null` misses rows where the field was never set, so everything is loaded and filtered here.)
  const everything = await prisma.amalItem.findMany({ orderBy: { createdAt: "asc" }, select: { id: true, titleBn: true, createdById: true, catalogKey: true } });
  const rows = everything.filter((row) => row.createdById == null);
  const ustadhMade = everything.filter((row) => row.createdById != null);
  const taken = new Set<string>();

  // A used duplicate is kept switched off with a "retired:" key, so it is never matched again.
  const dropDuplicate = async (id: string, key: string) => {
    const used = await prisma.dailyAmalEntry.count({ where: { responses: { some: { amalItemId: id } } } });
    if (!used) await prisma.amalItem.delete({ where: { id } });
    else await prisma.amalItem.update({ where: { id }, data: { isActive: false, catalogKey: `retired:${key}` } });
    removed += 1;
  };

  for (const [index, item] of AMAL_CATALOG.entries()) {
    const titles = new Set(
      [item.titleBn, ...(item.legacy ?? []), ...Object.entries(RENAMED_LEGACY).filter(([, to]) => to === item.titleBn).map(([from]) => from)].map(norm),
    );
    const keyed = rows.filter((row) => row.catalogKey === item.key && !taken.has(row.id));
    // Rows without a key are matched by name — only once, to give them the key.
    const unkeyed = rows.filter((row) => !taken.has(row.id) && !row.catalogKey && titles.has(norm(row.titleBn)));
    const matches = [...keyed, ...unkeyed];
    const adoptable = matches.length ? undefined : ustadhMade.find((row) => !taken.has(row.id) && norm(row.titleBn) === norm(item.titleBn));
    const existing = matches[0] ?? adoptable;
    if (existing) taken.add(existing.id);
    for (const duplicate of matches.slice(1)) {
      taken.add(duplicate.id);
      await dropDuplicate(duplicate.id, item.key);
    }
    const data = {
      category: item.category,
      inputType: item.inputType ?? AmalInputType.BOOLEAN,
      targetValue: item.targetValue ?? null,
      unit: item.unit ?? null,
      genderScope: item.genderScope ?? AmalAudience.ALL,
      specificDay: item.specificDay ?? null,
      exemptOnPeriod: item.exemptOnPeriod ?? false,
      order: (index + 1) * 10,
      catalogKey: item.key,
    };
    if (existing) {
      // `titleBn`, `points` and `isActive` are deliberately absent: an existing row keeps the name, points and on/off state set in the admin panel.
      await prisma.amalItem.update({ where: { id: existing.id }, data: adoptable ? { ...data, createdById: null } : data });
      updated += 1;
    } else {
      await prisma.amalItem.create({ data: { ...data, titleBn: item.titleBn, points: item.points ?? 1, isActive: true, createdById: null } });
      created += 1;
    }
  }

  // Ustadh-made items follow the catalog, keeping their relative order.
  const custom = (await prisma.amalItem.findMany({ orderBy: { order: "asc" }, select: { id: true, createdById: true } })).filter((row) => row.createdById != null);
  for (const [index, item] of custom.entries()) {
    await prisma.amalItem.update({ where: { id: item.id }, data: { order: (AMAL_CATALOG.length + index + 1) * 10 } });
  }
  // Removed system amals: delete the rows entirely.
  const removedTitles = new Set(REMOVED_TITLES.map(norm));
  // (MongoDB: `createdById: null` misses rows where the field was never set, so filter here.)
  const allRows = await prisma.amalItem.findMany({ select: { id: true, titleBn: true, createdById: true, catalogKey: true } });
  for (const row of allRows.filter((candidate) => candidate.createdById == null && !candidate.catalogKey && removedTitles.has(norm(candidate.titleBn)))) {
    await prisma.amalItem.delete({ where: { id: row.id } });
    removed += 1;
  }
  return { created, updated, removed, total: AMAL_CATALOG.length };
}

type StoredResponse = { amalItemId: string; valueBoolean?: boolean | null; valueNumber?: number | null; valueText?: string | null; score: number; maxScore: number };

/**
 * One-time data fixes that go with catalog changes. Safe to run again and again (each step skips what is done):
 * - মিসওয়াক can be ticked or counted: the ticks that an earlier version of this step turned into "১ বার"
 *   (every day up to 21 Dec 2026) are ticks again.
 * - "গীবত ও অনর্থক কথা" was split in two: on every day submitted before the split, both get a tick.
 * Runs after [syncAmalCatalog] (the Admin's "ক্যাটালগ সিঙ্ক" button).
 */
export async function migrateAmalData(prisma: PrismaClient) {
  const norm = (value: string) => value.normalize("NFC").trim();
  const round2 = (n: number) => Math.round(n * 100) / 100;
  const pct = (score: number, max: number) => (max <= 0 ? 0 : Math.round(Math.min(Math.max(score / max, 0), 1) * 10000) / 100);
  const items = await prisma.amalItem.findMany({ select: { id: true, titleBn: true, points: true, createdAt: true, createdById: true, catalogKey: true } });
  // Found by catalog key (names can be changed in the admin panel), or by the original name before keys were set.
  const system = (key: string, title: string) =>
    items.find((item) => item.createdById == null && item.catalogKey === key) ?? items.find((item) => item.createdById == null && !item.catalogKey && norm(item.titleBn) === norm(title));
  const miswak = system("miswak", "অজুর আগে মিসওয়াক করা");
  const gibot = system("no-gibot", "গীবত থেকে বিরত থাকা");
  const idle = system("no-idle-talk", "অনর্থক কথা থেকে বিরত থাকা");
  let miswakDays = 0;
  let splitDays = 0;

  if (miswak) {
    const entries = await prisma.dailyAmalEntry.findMany({
      where: { date: { lt: new Date("2026-12-22T00:00:00+06:00") }, responses: { some: { amalItemId: miswak.id } } },
      select: { id: true, responses: true },
    });
    for (const entry of entries) {
      const responses = entry.responses as StoredResponse[];
      const old = responses.find((r) => r.amalItemId === miswak.id);
      if (!old || old.valueBoolean != null || old.valueNumber !== 1) continue;
      const next = responses.map((r) => (r.amalItemId === miswak.id ? { ...r, valueBoolean: true, valueNumber: null } : r));
      await prisma.dailyAmalEntry.update({ where: { id: entry.id }, data: { responses: next } });
      miswakDays += 1;
    }
  }

  if (gibot && idle) {
    // Days saved before the new amal existed (submitted or locked); a day that already has an answer for it is left alone.
    const entries = await prisma.dailyAmalEntry.findMany({
      where: { status: { in: ["SUBMITTED", "LOCKED"] }, date: { lt: idle.createdAt } },
      select: { id: true, responses: true, totalScore: true, maxPossibleScore: true },
    });
    for (const entry of entries) {
      const responses = [...(entry.responses as StoredResponse[])];
      if (responses.some((r) => r.amalItemId === idle.id)) continue;
      let totalScore = entry.totalScore;
      let maxPossibleScore = entry.maxPossibleScore;
      const i = responses.findIndex((r) => r.amalItemId === gibot.id);
      if (i >= 0) {
        totalScore += gibot.points - responses[i].score;
        responses[i] = { ...responses[i], valueBoolean: true, score: gibot.points, maxScore: gibot.points };
      } else {
        responses.push({ amalItemId: gibot.id, valueBoolean: true, valueNumber: null, valueText: null, score: gibot.points, maxScore: gibot.points });
        totalScore += gibot.points;
        maxPossibleScore += gibot.points;
      }
      responses.push({ amalItemId: idle.id, valueBoolean: true, valueNumber: null, valueText: null, score: idle.points, maxScore: idle.points });
      totalScore = round2(totalScore + idle.points);
      maxPossibleScore = round2(maxPossibleScore + idle.points);
      await prisma.dailyAmalEntry.update({ where: { id: entry.id }, data: { responses, totalScore, maxPossibleScore, completionPercentage: pct(totalScore, maxPossibleScore) } });
      splitDays += 1;
    }
  }
  return { miswakDays, splitDays };
}
