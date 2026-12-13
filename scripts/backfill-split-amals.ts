import { PrismaClient } from "@prisma/client";

const PAIRS: Array<[from: string, to: string]> = [
  ["যুহরের আগের সুন্নাত", "যুহরের পরের সুন্নাত"],
  ["ইশার সুন্নাত", "বিতরের নামাজ"],
];
type Response = { amalItemId: string; valueBoolean: boolean | null; valueNumber: number | null; valueText: string | null; score: number; maxScore: number };
const prisma = new PrismaClient();
const norm = (s: string) => s.normalize("NFC").trim();
const round2 = (n: number) => Math.round(n * 100) / 100;
const pct = (score: number, max: number) => (max <= 0 ? 0 : Math.round(Math.min(Math.max(score / max, 0), 1) * 10000) / 100);

async function main() {
  if (!process.env.DATABASE_URL) { console.log("[backfill-split-amals] DATABASE_URL নেই — বাদ দেওয়া হলো"); return; }
  const items = await prisma.amalItem.findMany({ select: { id: true, titleBn: true, points: true, createdAt: true } });
  const find = (title: string) => {
    const hits = items.filter((i) => norm(i.titleBn) === norm(title));
    return hits.length === 1 ? hits[0] : null;
  };
  const changes = new Map<string, { responses: Response[]; totalScore: number; maxPossibleScore: number }>();
  for (const [fromTitle, toTitle] of PAIRS) {
    const from = find(fromTitle);
    const to = find(toTitle);
    if (!from || !to) { console.log(`[backfill-split-amals] "${fromTitle}" / "${toTitle}" ঠিক একটা করে পাওয়া যায়নি — বাদ`); continue; }
    // শুধু নতুন আমল তৈরির আগে শেষবার সেভ হওয়া দিন; তার পরের দিনে নিজস্ব উত্তর আছে।
    const entries = await prisma.dailyAmalEntry.findMany({
      where: { updatedAt: { lt: to.createdAt }, responses: { some: { amalItemId: from.id } } },
      select: { id: true, responses: true, totalScore: true, maxPossibleScore: true },
    });
    let copied = 0, ticked = 0;
    for (const entry of entries) {
      const c = changes.get(entry.id) ?? { responses: [...entry.responses], totalScore: entry.totalScore, maxPossibleScore: entry.maxPossibleScore };
      if (c.responses.some((r) => r.amalItemId === to.id)) continue; // আগের উত্তর কখনো বদলাবে না
      const old = c.responses.find((r) => r.amalItemId === from.id);
      if (!old) continue;
      const score = round2((old.maxScore > 0 ? old.score / old.maxScore : 0) * to.points);
      c.responses.push({ amalItemId: to.id, valueBoolean: old.valueBoolean ?? null, valueNumber: old.valueNumber ?? null, valueText: old.valueText ?? null, score, maxScore: to.points });
      c.totalScore = round2(c.totalScore + score);
      c.maxPossibleScore = round2(c.maxPossibleScore + to.points);
      changes.set(entry.id, c);
      copied++; if (old.valueBoolean === true) ticked++;
    }
    console.log(`[backfill-split-amals] ${fromTitle} → ${toTitle}: ${copied} দিনে কপি (${ticked}টা টিক)`);
  }
  for (const [id, c] of changes) {
    await prisma.dailyAmalEntry.update({ where: { id }, data: { responses: c.responses, totalScore: c.totalScore, maxPossibleScore: c.maxPossibleScore, completionPercentage: pct(c.totalScore, c.maxPossibleScore) } });
  }
  console.log(`[backfill-split-amals] মোট ${changes.size}টা দিন হালনাগাদ হলো`);
}

main()
  .catch((e) => console.error("[backfill-split-amals] ব্যর্থ (build চলবে):", e))
  .finally(() => prisma.$disconnect());
