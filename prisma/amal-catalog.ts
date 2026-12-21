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
const salah = (titleBn: string, extra: Partial<CatalogItem> = {}): CatalogItem => ({ titleBn, category: AmalCategory.SALAH, exemptOnPeriod: true, ...extra });

export const AMAL_CATALOG: CatalogItem[] = [
  // ── ফজর ──
  salah("ফজরের সুন্নাত"),
  salah("ফজর — তাকবীরে উলা", { legacy: ["ফজর — জামাতের সাথে তাকবীরে উলা", "ফজরের তাকবীরে উলা"], genderScope: MALE }),
  salah("ফজর — আউয়াল ওয়াক্তে আদায়", { genderScope: FEMALE }),
  salah("ফজরের পর আয়াতুল কুরসী ও ৩ তাসবীহ", { legacy: ["ফজরের পর আয়াতুল কুরসী ও তিন তাসবীহ"] }),
  salah("ইশরাকের নামাজ"),
  // ── যুহর ──
  salah("যুহরের আগের সুন্নাত", { legacy: ["যুহরের আগের ও পরের সুন্নাত"] }),
  salah("যুহর — তাকবীরে উলা", { legacy: ["যুহর — জামাতের সাথে তাকবীরে উলা", "যুহরের তাকবীরে উলা"], genderScope: MALE }),
  salah("যুহর — আউয়াল ওয়াক্তে আদায়", { genderScope: FEMALE }),
  salah("যুহরের পর আয়াতুল কুরসী ও ৩ তাসবীহ", { legacy: ["যুহরের পর আয়াতুল কুরসী ও তিন তাসবীহ"] }),
  salah("যুহরের পরের সুন্নাত"),
  // ── আসর ──
  salah("আসর — তাকবীরে উলা", { legacy: ["আসর — জামাতের সাথে তাকবীরে উলা", "আসরের তাকবীরে উলা"], genderScope: MALE }),
  salah("আসর — আউয়াল ওয়াক্তে আদায়", { genderScope: FEMALE }),
  salah("আসরের পর আয়াতুল কুরসী ও ৩ তাসবীহ", { legacy: ["আসরের পর আয়াতুল কুরসী ও তিন তাসবীহ"] }),
  // ── মাগরিব ──
  salah("মাগরিব — তাকবীরে উলা", { legacy: ["মাগরিব — জামাতের সাথে তাকবীরে উলা", "মাগরিবের তাকবীরে উলা"], genderScope: MALE }),
  salah("মাগরিব — আউয়াল ওয়াক্তে আদায়", { genderScope: FEMALE }),
  salah("মাগরিবের পর আয়াতুল কুরসী ও ৩ তাসবীহ", { legacy: ["মাগরিবের পর আয়াতুল কুরসী ও তিন তাসবীহ"] }),
  salah("মাগরিবের সুন্নাত"),
  // ── ইশা ──
  salah("ইশা — তাকবীরে উলা", { legacy: ["ইশা — জামাতের সাথে তাকবীরে উলা", "ইশার তাকবীরে উলা"], genderScope: MALE }),
  salah("ইশা — আউয়াল ওয়াক্তে আদায়", { genderScope: FEMALE }),
  salah("ইশার পর আয়াতুল কুরসী ও ৩ তাসবীহ", { legacy: ["ইশার পর আয়াতুল কুরসী ও তিন তাসবীহ"] }),
  salah("ইশার সুন্নাত", { legacy: ["ইশার সুন্নাত ও বিতর"] }),
  salah("বিতরের নামাজ"),
  salah("তাহাজ্জুদ"),

  // ── জুমার বিশেষ আমল (শুধু শুক্রবার) ──
  { titleBn: "জুমার দিনের গোসল, পরিচ্ছন্নতা ও সুগন্ধি", category: AmalCategory.JUMUAH, specificDay: Weekday.FRIDAY, genderScope: MALE },
  { titleBn: "আগেভাগে মসজিদে গিয়ে জুমা আদায়", legacy: ["আগেভাগে মসজিদে গিয়ে জুমার নামাজ আদায়"], category: AmalCategory.JUMUAH, specificDay: Weekday.FRIDAY, genderScope: MALE, points: 2 },
  { titleBn: "মনোযোগ দিয়ে খুতবা শোনা", category: AmalCategory.JUMUAH, specificDay: Weekday.FRIDAY, genderScope: MALE },
  { titleBn: "সূরা কাহাফ তিলাওয়াত", legacy: ["শুক্রবার সূরা কাহাফের তিলাওয়াত"], category: AmalCategory.JUMUAH, specificDay: Weekday.FRIDAY, points: 2, exemptOnPeriod: true },
  { titleBn: "দরূদ শরীফ পাঠ", legacy: ["বেশি বেশি দরূদ শরীফ পাঠ"], category: AmalCategory.JUMUAH, specificDay: Weekday.FRIDAY, inputType: AmalInputType.COUNT, targetValue: 100, unit: "বার", points: 2 },
  { titleBn: "আসর থেকে মাগরিব পর্যন্ত দোয়ায় মশগুল থাকা", category: AmalCategory.JUMUAH, specificDay: Weekday.FRIDAY },

  // ── নফল রোজা — শুধু সুন্নাত রোজার দিনে দেখায় (সোম/বৃহস্পতি, আরাফা, আশুরা, আইয়ামে বীজ, শাওয়াল);
  //    নিয়মটি src/lib/amal-rules.ts-এ, শিরোনাম দিয়ে চেনা হয় — শিরোনাম বদলাবেন না। ──
  { titleBn: "নফল রোজা", legacy: ["সোমবারের নফল রোজা", "বৃহস্পতিবারের নফল রোজা", "আজকের নফল রোজা (সোম/বৃহস্পতি/আইয়ামে বীজ)"], category: AmalCategory.SUNNAH, points: 3, exemptOnPeriod: true },

  // ── কুরআন ──
  { titleBn: "কুরআন তিলাওয়াত", legacy: ["আধা ঘণ্টার অধিক কুরআন তিলাওয়াত"], category: AmalCategory.QURAN, inputType: AmalInputType.MINUTES, targetValue: 30, unit: "মিনিট", points: 2, exemptOnPeriod: true },
  { titleBn: "কুরআনের তরজমা পাঠ", legacy: ["তরজমা পাঠের পরিমাণ"], category: AmalCategory.QURAN, inputType: AmalInputType.AYAT, targetValue: 10, unit: "আয়াত", points: 2 },

  // ── যিকির ও দোয়া ──
  { titleBn: "সকাল-সন্ধ্যার মাসনুন যিকির", category: AmalCategory.DHIKR },
  { titleBn: "আল্লাহর কাছে মুনাজাত ও দোয়া", legacy: ["অধিক মুনাজাত করা"], category: AmalCategory.DHIKR },
  { titleBn: "নির্ধারিত যিকির", legacy: ["প্রতিদিন ৭০০ বার নির্ধারিত যিকির"], category: AmalCategory.DHIKR, inputType: AmalInputType.COUNT, targetValue: 700, unit: "বার", points: 2 },

  // ── সুন্নাহ ──
  // টিক দেওয়া যায়, অথবা কতবার মিসওয়াক করেছেন লেখা যায় (src/lib/amal-tick.ts); একবার করলেই পূর্ণ। আগের টিক টিকই থাকে (migrateAmalData)।
  { titleBn: "অজুর আগে মিসওয়াক করা", legacy: ["প্রত্যেক অজুর পূর্বে মিসওয়াক করা"], category: AmalCategory.SUNNAH, inputType: AmalInputType.COUNT, targetValue: 1, unit: "বার" },
  { titleBn: "দৈনন্দিন কাজে মাসনুন দোয়া পড়া", legacy: ["প্রত্যেক কাজে মাসনুন দুয়ার আমল"], category: AmalCategory.SUNNAH },

  // ── আত্মসংযম ──
  { titleBn: "শরয়ী পর্দা রক্ষা করা", category: AmalCategory.SELF_DISCIPLINE, genderScope: FEMALE },
  { titleBn: "দৃষ্টির হেফাজত করা", legacy: ["পাপে দৃষ্টি না দেওয়া"], category: AmalCategory.SELF_DISCIPLINE },
  { titleBn: "মোবাইলের অপ্রয়োজনীয় ব্যবহার থেকে বিরত থাকা", legacy: ["অতিরিক্ত মোবাইল ব্যবহার না করা"], category: AmalCategory.SELF_DISCIPLINE },

  // ── আখলাক ──
  // আগে একটাই আমল ছিল "গীবত ও অনর্থক কথা থেকে বিরত থাকা" — এখন দুটো। আগের জমা দেওয়া দিনে দুটোতেই টিক (migrateAmalData)।
  { titleBn: "গীবত থেকে বিরত থাকা", legacy: ["গীবত ও অনর্থক কথা থেকে বিরত থাকা", "কারও গীবত বা অপ্রয়োজনীয় কথা না বলা"], category: AmalCategory.CHARACTER },
  { titleBn: "অনর্থক কথা থেকে বিরত থাকা", category: AmalCategory.CHARACTER },
  { titleBn: "রাগ নিয়ন্ত্রণে রাখা", legacy: ["রাগ প্রকাশ না করা"], category: AmalCategory.CHARACTER },
  { titleBn: "পরিবারের সাথে ভালো ব্যবহার", category: AmalCategory.CHARACTER },
  { titleBn: "আত্মীয়দের খোঁজ নেওয়া", category: AmalCategory.CHARACTER },

  // ── খেদমত ──
  { titleBn: "মানুষের উপকার ও খেদমত করা", legacy: ["কারও উপকার / খেদমত / সেবা করা"], category: AmalCategory.SERVICE },
  { titleBn: "ঘরের কাজে সহযোগিতা করা", legacy: ["ঘরের কাজে সাহায্য করা"], category: AmalCategory.SERVICE },

  // ── অধ্যয়ন ──
  { titleBn: "দ্বীনি বই পাঠ", legacy: ["দ্বীনি বই পাঠের পরিমাণ"], category: AmalCategory.READING, inputType: AmalInputType.PAGES, targetValue: 10, unit: "পৃষ্ঠা", points: 2 },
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
 * - System rows (`createdById` empty) are matched by title / legacy title. If a catalog amal has no system row but
 *   Ustadhji already created one with the same title (NFC-compared), that row is ADOPTED (made a system row) instead of
 *   creating a second copy. Other Ustadh-made items keep their settings and are ordered after the catalog.
 * - `isActive` of an existing row is never changed (an amal Ustadhji switched off stays off; it is hidden everywhere).
 */
export async function syncAmalCatalog(prisma: PrismaClient) {
  let created = 0;
  let updated = 0;
  let removed = 0;
  // Bengali has two encodings for য় / ড় / ঢ় (precomposed vs. base + nukta), so
  // titles are compared after NFC normalisation — never by raw string equality.
  const norm = (value: string) => value.normalize("NFC").trim();
  // (MongoDB: `createdById: null` misses rows where the field was never set, so everything is loaded and filtered here.)
  const everything = await prisma.amalItem.findMany({ orderBy: { createdAt: "asc" }, select: { id: true, titleBn: true, createdById: true } });
  const rows = everything.filter((row) => row.createdById == null);
  const ustadhMade = everything.filter((row) => row.createdById != null);
  const adopted = new Set<string>();

  for (const [index, item] of AMAL_CATALOG.entries()) {
    const titles = new Set(
      [item.titleBn, ...(item.legacy ?? []), ...Object.entries(RENAMED_LEGACY).filter(([, to]) => to === item.titleBn).map(([from]) => from)].map(norm),
    );
    const matches = rows.filter((row) => titles.has(norm(row.titleBn)));
    // No system row: take over the Ustadh-made row with the same title rather than creating a duplicate.
    const adoptable = matches.length ? undefined : ustadhMade.find((row) => !adopted.has(row.id) && norm(row.titleBn) === norm(item.titleBn));
    const existing = matches[0] ?? adoptable;
    if (adoptable) adopted.add(adoptable.id);
    // Extra copies of the same amal: drop them if no entry ever used them, otherwise switch them off
    // (kept for past reports) so a member never sees the same amal twice.
    for (const duplicate of matches.slice(1)) {
      const used = await prisma.dailyAmalEntry.count({ where: { responses: { some: { amalItemId: duplicate.id } } } });
      if (!used) await prisma.amalItem.delete({ where: { id: duplicate.id } });
      else await prisma.amalItem.update({ where: { id: duplicate.id }, data: { isActive: false } });
      removed += 1;
    }
    const data = {
      titleBn: item.titleBn,
      category: item.category,
      inputType: item.inputType ?? AmalInputType.BOOLEAN,
      targetValue: item.targetValue ?? null,
      unit: item.unit ?? null,
      points: item.points ?? 1,
      genderScope: item.genderScope ?? AmalAudience.ALL,
      specificDay: item.specificDay ?? null,
      exemptOnPeriod: item.exemptOnPeriod ?? false,
      order: (index + 1) * 10,
    };
    if (existing) {
      // `isActive` is deliberately absent from `data`: an existing row keeps its on/off state.
      await prisma.amalItem.update({ where: { id: existing.id }, data: adoptable ? { ...data, createdById: null } : data });
      updated += 1;
    } else {
      await prisma.amalItem.create({ data: { ...data, isActive: true, createdById: null } });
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
  const allRows = await prisma.amalItem.findMany({ select: { id: true, titleBn: true, createdById: true } });
  for (const row of allRows.filter((candidate) => candidate.createdById == null && removedTitles.has(norm(candidate.titleBn)))) {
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
  const items = await prisma.amalItem.findMany({ select: { id: true, titleBn: true, points: true, createdAt: true, createdById: true } });
  const system = (title: string) => items.filter((item) => item.createdById == null && norm(item.titleBn) === norm(title));
  const miswak = system("অজুর আগে মিসওয়াক করা")[0];
  const gibot = system("গীবত থেকে বিরত থাকা")[0];
  const idle = system("অনর্থক কথা থেকে বিরত থাকা")[0];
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
