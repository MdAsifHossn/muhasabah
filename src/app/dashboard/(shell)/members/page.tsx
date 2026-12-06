import { DailyEntryStatus, Role } from "@prisma/client";
import { addDays } from "date-fns";
import { UsersRound } from "lucide-react";

import { EmptyState } from "@/components/design/empty-state";
import { PageHeader } from "@/components/design/page-header";
import { MemberBoard, type BoardMember } from "@/components/ustad/member-board";
import { bangladeshDateKey, formatBanglaDate, getBangladeshToday, startOfBangladeshDay } from "@/lib/dates";
import { requireUser } from "@/lib/permissions";
import { prisma } from "@/lib/prisma";
import { loadPrayerStreaks } from "@/lib/streaks";

export const metadata = { title: "সবার আমলনামা" };

const SUBMITTED = [DailyEntryStatus.SUBMITTED, DailyEntryStatus.LOCKED];

/**
 * সবার আমলনামা — every signed-in member sees everyone's today status, 7-day trend and
 * streak, and can open their khata read-only. Members who hid their Amalnama stay hidden.
 */
export default async function MembersPage() {
  const session = await requireUser();
  const today = startOfBangladeshDay(getBangladeshToday());

  const members = await prisma.user.findMany({
    where: { isActive: true, role: Role.MEMBER },
    orderBy: { name: "asc" },
    select: { id: true, name: true, gender: true, hideAmalnama: true, joinedAt: true },
  });

  const days = Array.from({ length: 7 }, (_, index) => startOfBangladeshDay(addDays(today, index - 6)));
  const dayKeys = days.map(bangladeshDateKey);
  const visibleMembers = members.filter((member) => !member.hideAmalnama || member.id === session.user.id);
  const visibleIds = visibleMembers.map((member) => member.id);

  const [weekEntries, lastSubmitted, streaks] = await Promise.all([
    prisma.dailyAmalEntry.findMany({
      where: { userId: { in: visibleIds }, date: { gte: days[0], lte: today } },
      select: { userId: true, date: true, status: true, completionPercentage: true },
    }),
    prisma.dailyAmalEntry.groupBy({
      by: ["userId"],
      where: { userId: { in: visibleIds }, status: { in: SUBMITTED } },
      _max: { date: true },
    }),
    loadPrayerStreaks(visibleMembers),
  ]);

  const lastByUser = new Map(lastSubmitted.map((row) => [row.userId, row._max.date]));
  const entryMap = new Map(weekEntries.map((entry) => [`${entry.userId}:${bangladeshDateKey(entry.date)}`, entry]));
  const todayKey = bangladeshDateKey(today);
  const threeDaysAgo = startOfBangladeshDay(addDays(today, -2));
  const visibleSet = new Set(visibleIds);

  const board: BoardMember[] = members.map((member) => {
    if (!visibleSet.has(member.id))
      return { id: member.id, name: member.name, gender: member.gender, hidden: true, todayStatus: null, todayPercent: null, weekPercent: null, lastSubmitted: null, needsAttention: false, spark: [], streak: null };
    const joined = startOfBangladeshDay(member.joinedAt);
    const memberDays = days.filter((day) => day >= joined);
    const spark = dayKeys.map((key, index) => {
      const entry = entryMap.get(`${member.id}:${key}`);
      if (days[index] < joined) return null;
      return entry && SUBMITTED.includes(entry.status as (typeof SUBMITTED)[number]) ? Math.round(entry.completionPercentage) : null;
    });
    const weekPercent = memberDays.length ? Math.round(spark.reduce<number>((sum, value) => sum + (value ?? 0), 0) / memberDays.length) : null;
    const todayEntry = entryMap.get(`${member.id}:${todayKey}`);
    const todayStatus = todayEntry ? (SUBMITTED.includes(todayEntry.status as (typeof SUBMITTED)[number]) ? "submitted" : "draft") : "none";
    const last = lastByUser.get(member.id) ?? null;
    const inactiveLong = (!last || last < threeDaysAgo) && joined < threeDaysAgo;
    const streak = streaks.get(member.id);
    return {
      id: member.id,
      name: member.name,
      gender: member.gender,
      hidden: false,
      todayStatus,
      todayPercent: todayEntry ? Math.round(todayEntry.completionPercentage) : null,
      weekPercent,
      lastSubmitted: last ? formatBanglaDate(last) : null,
      needsAttention: inactiveLong || (weekPercent !== null && memberDays.length >= 3 && weekPercent < 40),
      spark,
      streak: streak ? { current: streak.current, best: streak.best, label: streak.label } : null,
    };
  });

  return (
    <div className="space-y-5 sm:space-y-6">
      <PageHeader
        eyebrow="সবার আমলনামা"
        title="সদস্যদের আজকের আমলনামা"
        description={`${formatBanglaDate(today)} — কে আজ জমা দিয়েছেন, গত ৭ দিনের ধারা ও খাতা। যারা আমলনামা গোপন রেখেছেন তাঁদেরটা দেখা যাবে না।`}
      />
      {members.length ? (
        <MemberBoard members={board} readOnly />
      ) : (
        <EmptyState icon={UsersRound} title="এখনও কোনো সদস্য নেই" description="সদস্যরা নিবন্ধন করলে এখানে দেখা যাবে।" />
      )}
    </div>
  );
}
