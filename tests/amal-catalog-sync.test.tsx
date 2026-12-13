import assert from "node:assert/strict";
import test from "node:test";

import type { PrismaClient } from "@prisma/client";

import { AMAL_CATALOG, syncAmalCatalog } from "../prisma/amal-catalog";

type Row = {
  id: string;
  titleBn: string;
  category: string;
  inputType: string;
  points: number;
  order: number;
  isActive: boolean;
  genderScope: string;
  exemptOnPeriod: boolean;
  createdAt: Date;
  createdById?: string | null;
  [key: string]: unknown;
};

/** A tiny in-memory stand-in for the parts of Prisma the sync uses. */
function fakePrisma(rows: Row[]) {
  let nextId = 1000;
  const pick = (row: Row, select?: Record<string, boolean>) => (select ? Object.fromEntries(Object.keys(select).map((key) => [key, row[key]])) : { ...row });
  const prisma = {
    amalItem: {
      findMany: async (args: { orderBy?: Record<string, "asc" | "desc">; select?: Record<string, boolean> } = {}) => {
        const list = [...rows];
        const [key, dir] = Object.entries(args.orderBy ?? {})[0] ?? [];
        if (key) list.sort((a, b) => ((a[key] as number | Date) > (b[key] as number | Date) ? 1 : -1) * (dir === "desc" ? -1 : 1));
        return list.map((row) => pick(row, args.select));
      },
      update: async ({ where, data }: { where: { id: string }; data: Record<string, unknown> }) => {
        const row = rows.find((candidate) => candidate.id === where.id)!;
        Object.assign(row, data);
        return row;
      },
      create: async ({ data }: { data: Record<string, unknown> }) => {
        const row = { id: `new${nextId++}`, createdAt: new Date(), ...data } as Row;
        rows.push(row);
        return row;
      },
      delete: async ({ where }: { where: { id: string } }) => {
        rows.splice(rows.findIndex((candidate) => candidate.id === where.id), 1);
      },
    },
    dailyAmalEntry: { count: async () => 0 },
  };
  return prisma as unknown as PrismaClient;
}

const base = (id: string, titleBn: string, order: number, extra: Partial<Row> = {}): Row => ({
  id,
  titleBn,
  category: "SALAH",
  inputType: "BOOLEAN",
  points: 1,
  order,
  isActive: true,
  genderScope: "ALL",
  exemptOnPeriod: true,
  createdAt: new Date(2026, 0, 1 + order),
  ...extra,
});

function liveLikeState(): Row[] {
  return [
    // renamed system rows (same ids as before the rename)
    base("zuhr-before", "যুহরের আগের সুন্নাত", 60),
    base("isha-sunnah", "ইশার সুন্নাত", 190),
    // made in the Ustadh panel (createdById set)
    base("zuhr-after", "যুহরের পরের সুন্নাত", 400, { createdById: "ustadh1" }),
    base("witr", "বিতরের নামাজ", 410, { createdById: "ustadh1" }),
    // switched off on purpose
    base("off-1", "জুমার দিনের গোসল, পরিচ্ছন্নতা ও সুগন্ধি", 230, { category: "JUMUAH", isActive: false, createdById: null }),
    base("off-2", "মনোযোগ দিয়ে খুতবা শোনা", 250, { category: "JUMUAH", isActive: false }),
    base("off-3", "দরূদ শরীফ পাঠ", 260, { category: "JUMUAH", isActive: false }),
    base("off-4", "আসর থেকে মাগরিব পর্যন্ত দোয়ায় মশগুল থাকা", 270, { category: "JUMUAH", isActive: false }),
    base("off-5", "নফল রোজা", 280, { category: "SUNNAH", isActive: false }),
  ];
}

test("sync adopts Ustadh-made rows, keeps switched-off amals off and is repeatable", async () => {
  const rows = liveLikeState();
  const prisma = fakePrisma(rows);

  await syncAmalCatalog(prisma);
  await syncAmalCatalog(prisma);

  // no title appears twice
  const titles = rows.map((row) => row.titleBn.normalize("NFC"));
  assert.equal(new Set(titles).size, titles.length, "duplicate titles after sync");

  // the Ustadh-made rows were adopted: same ids, now system rows, still active
  for (const id of ["zuhr-after", "witr"]) {
    const row = rows.find((candidate) => candidate.id === id)!;
    assert.equal(row.createdById, null);
    assert.equal(row.isActive, true);
  }
  // the renamed rows kept their ids and names
  assert.equal(rows.find((row) => row.id === "zuhr-before")!.titleBn, "যুহরের আগের সুন্নাত");
  assert.equal(rows.find((row) => row.id === "isha-sunnah")!.titleBn, "ইশার সুন্নাত");

  // switched-off amals stay off
  for (const id of ["off-1", "off-2", "off-3", "off-4", "off-5"]) assert.equal(rows.find((row) => row.id === id)!.isActive, false, id);

  // order: যুহর then ইশা blocks as specified
  const ordered = [...rows].sort((a, b) => a.order - b.order).map((row) => row.titleBn);
  const at = (title: string) => ordered.indexOf(title);
  assert.ok(at("যুহরের আগের সুন্নাত") < at("যুহর — জামাতের সাথে তাকবীরে উলা"));
  assert.ok(at("যুহর — আউয়াল ওয়াক্তে আদায়") < at("যুহরের পর আয়াতুল কুরসী ও তিন তাসবীহ"));
  assert.ok(at("যুহরের পর আয়াতুল কুরসী ও তিন তাসবীহ") < at("যুহরের পরের সুন্নাত"));
  assert.ok(at("ইশার পর আয়াতুল কুরসী ও তিন তাসবীহ") < at("ইশার সুন্নাত"));
  assert.ok(at("ইশার সুন্নাত") < at("বিতরের নামাজ"));
  assert.ok(at("বিতরের নামাজ") < at("তাহাজ্জুদ"));

  // nothing but the catalog remains (the five off amals are catalog entries too)
  assert.equal(rows.length, AMAL_CATALOG.length);
});
