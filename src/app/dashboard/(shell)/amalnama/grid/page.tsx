import { TZDate } from "@date-fns/tz";
import { Role } from "@prisma/client";
import { tickOrCount, tickOrCountShows } from "@/lib/amal-tick";
import { format, subDays } from "date-fns";
import { bn } from "date-fns/locale";
import { ShieldAlert } from "lucide-react";

import {
  GRID_RANGE_OPTIONS,
  GridRangeChips,
  GridView,
  parseGridDays,
  weekdayShortLabels,
  type GridCell,
  type GridColumn,
  type GridComment,
  type GridRow,
} from "@/components/amalnama/grid-view";
import { getAmalCommentClient } from "@/components/amalnama/comment-db";
import { HiddenAmalnamaCard } from "@/components/amalnama/member-report";
import { MemberPicker } from "@/components/amalnama/member-picker";
import { PrayerStreakCard } from "@/components/amalnama/prayer-streak-card";
import { toBn, type ReportItem } from "@/components/amalnama/report-data";
import { EmptyState } from "@/components/design/empty-state";
import { PageHeader } from "@/components/design/page-header";
import { Badge } from "@/components/ui/badge";
import { genderLabels } from "@/lib/amal-audience";
import { loadMemberReport } from "@/lib/analytics";
import {
  APP_TIME_ZONE,
  bangladeshDateKey,
  formatBanglaDate,
  getBangladeshToday,
  startOfBangladeshDay,
  isWithinMemberEditWindow,
} from "@/lib/dates";
import { canReview, isStaffRole, requireUser } from "@/lib/permissions";
import { prisma } from "@/lib/prisma";
import { loadPrayerStreak } from "@/lib/streaks";

export const metadata = { title: "আমলনামা গ্রিড" };

/** `?days=all` never renders more columns than this (most recent window kept): one year. */
const MAX_ALL_DAYS = 366;

/** তাকবীরে উলা (brothers) / আউয়াল ওয়াক্ত (sisters) rows get their own colour. */
const HIGHLIGHT_TITLE = /তাকবীরে\s*উলা|আউয়াল\s*ওয়াক্ত/;

/** The last 12 months (this month first), labelled in Bangla. */
function lastTwelveMonths() {
  const today = new TZDate(new Date(), APP_TIME_ZONE);
  return Array.from({ length: 12 }, (_, index) => {
    const date = new TZDate(today.getFullYear(), today.getMonth() - index, 1, APP_TIME_ZONE);
    return { key: format(date, "yyyy-MM"), label: format(date, "MMMM yyyy", { locale: bn }) };
  });
}

export default async function AmalnamaGridPage({
  searchParams,
}: {
  searchParams: Promise<{ member?: string; days?: string; month?: string }>;
}) {
  const session = await requireUser();
  const isSupervisor = isStaffRole(session.user.role);
  // Ustadhji or an আমল-অ্যাডমিন: may open anyone's grid and comment (only Ustadhji edits / deletes days).
  const isReviewer = canReview(session.user);
  const params = await searchParams;
  const months = lastTwelveMonths();
  const month = typeof params.month === "string" ? months.find((entry) => entry.key === params.month) ?? null : null;
  const range = parseGridDays(params.days);
  const rangeLabel = month ? month.label : GRID_RANGE_OPTIONS.find((option) => option.key === range)?.label ?? "৭ দিন";
  const requestedId =
    typeof params.member === "string" && /^[a-f\d]{24}$/i.test(params.member)
      ? params.member
      : null;
  // Everyone may open any member's khata via ?member= (read-only); a hidden one shows the hidden card.
  const targetId = requestedId ?? session.user.id;

  const member = await prisma.user.findUnique({
    where: { id: targetId },
    select: {
      id: true,
      name: true,
      role: true,
      gender: true,
      hideAmalnama: true,
      joinedAt: true,
    },
  });
  if (!member)
    return (
      <EmptyState
        title="সদস্য পাওয়া যায়নি"
        description="অন্য সদস্য বেছে আবার চেষ্টা করুন।"
      />
    );

  const isSelf = member.id === session.user.id;
  const isUstadMember = member.role === Role.USTADH;
  const pickerMembers = await prisma.user.findMany({
    where: { isActive: true, role: Role.MEMBER, ...(isReviewer ? {} : { OR: [{ hideAmalnama: false }, { id: session.user.id }] }) },
    orderBy: { name: "asc" },
    select: { id: true, name: true, gender: true },
  });
  const blockedOther = false;
  const hidden = !isSelf && (member.hideAmalnama || isUstadMember);

  return (
    <div className="space-y-5">
      <PageHeader
        eyebrow={`আমলনামা রিপোর্ট • ${rangeLabel}`}
        title={isSelf ? "আমার আমলনামা" : `${member.name}-এর আমলনামা`}
        description="কাগজের আমলনামার মতো — প্রতিটি দিনে কোন আমল হয়েছে, কোনটি মিস হয়েছে একনজরে।"
        meta={
          <>
            <Badge variant={member.gender === "FEMALE" ? "female" : "soft"}>
              {genderLabels[member.gender]}
            </Badge>
            {member.role === Role.USTADH ? (
              <Badge variant="gold">উস্তাদজি (অ্যাডমিন)</Badge>
            ) : null}
          </>
        }
      />

      {blockedOther ? (
        <p className="flex items-start gap-2 rounded-2xl bg-warning-soft px-4 py-3 text-xs font-semibold leading-5 text-warning">
          <ShieldAlert className="mt-0.5 size-4 shrink-0" />
          আপনি শুধুমাত্র নিজের আমলনামা দেখতে পারবেন — তাই আপনার নিজের গ্রিড
          দেখানো হচ্ছে।
        </p>
      ) : null}

      <MemberPicker members={pickerMembers} selectedId={member.id} days={range} month={month?.key ?? null} />

      <GridRangeChips
        active={month ? null : range}
        memberId={!isSelf ? member.id : undefined}
        months={months}
        activeMonth={month?.key ?? null}
        canPrint={isSelf || isReviewer}
      />

      {hidden ? (
        <HiddenAmalnamaCard name={member.name} role={member.role} />
      ) : (
        <GridData
          member={member}
          range={range}
          month={month?.key ?? null}
          rangeLabel={rangeLabel}
          isSelf={isSelf}
          viewerId={session.user.id}
          canFeedback={isReviewer}
          canManage={isSupervisor}
        />
      )}
    </div>
  );
}

async function GridData({
  member,
  range,
  month,
  rangeLabel,
  isSelf,
  viewerId,
  canFeedback,
  canManage,
}: {
  member: { id: string; name: string; gender: string; joinedAt: Date };
  range: ReturnType<typeof parseGridDays>;
  month: string | null;
  rangeLabel: string;
  isSelf: boolean;
  viewerId: string;
  canFeedback: boolean;
  canManage: boolean;
}) {
  const today = startOfBangladeshDay(getBangladeshToday());
  const span = range === "all" ? MAX_ALL_DAYS : Number(range);
  let requestedStart = startOfBangladeshDay(subDays(today, span - 1));
  let windowEnd = today;
  if (month) {
    const [year, monthNumber] = month.split("-").map(Number);
    requestedStart = startOfBangladeshDay(new Date(`${month}-01T12:00:00+06:00`));
    const lastDay = new Date(Date.UTC(year, monthNumber, 0)).getUTCDate();
    const monthEnd = startOfBangladeshDay(new Date(`${month}-${String(lastDay).padStart(2, "0")}T12:00:00+06:00`));
    windowEnd = monthEnd.getTime() < today.getTime() ? monthEnd : today;
  }
  const joined = startOfBangladeshDay(member.joinedAt);
  const truncated =
    !month && range === "all" && joined.getTime() < requestedStart.getTime();

  const [{ items, report }, streak] = await Promise.all([
    loadMemberReport(member, requestedStart, windowEnd),
    loadPrayerStreak(member),
  ]);
  if (report.days.length === 0)
    return (
      <EmptyState
        title="এই সময়ে কোনো দিন নেই"
        description="সদস্য যোগ দেওয়ার পরের দিনগুলো এখানে দেখা যাবে।"
      />
    );

  // Rows: every amal that applied on at least one day of the window, in catalogue order.
  const usedIds = new Set(
    report.days.flatMap((day) => day.items.map((item) => item.id)),
  );
  const rowItems: ReportItem[] = items.filter((item) => usedIds.has(item.id));
  const todayKey = bangladeshDateKey(today);

  const columns: GridColumn[] = report.days.map((day) => {
    const zoned = new TZDate(day.date, APP_TIME_ZONE);
    return {
      key: day.key,
      dayNumber: toBn(zoned.getDate()),
      weekday: weekdayShortLabels[day.weekday],
      monthKey: format(zoned, "yyyy-MM"),
      monthLabel: format(zoned, "MMMM yyyy", { locale: bn }),
      fullLabel: format(zoned, "d MMMM yyyy, EEEE", { locale: bn }),
      isPeriodDay: day.isPeriodDay,
      isToday: day.key === todayKey,
      isFriday: day.weekday === "FRIDAY",
      hasEntry: Boolean(day.entry),
      percent: day.percent,
      entryId: day.entry?.id ?? null,
      selfEditable: isSelf && isWithinMemberEditWindow(day.date),
    };
  });

  let comments: GridComment[] = [];
  try {
    comments = await getAmalCommentClient().amalComment.findMany({
      where: { memberId: member.id },
      orderBy: { createdAt: "desc" },
      take: 30,
      select: {
        id: true,
        memberId: true,
        authorId: true,
        comment: true,
        createdAt: true,
        author: { select: { name: true, role: true } },
      },
    });
  } catch {
    comments = [];
  }

  const rows: GridRow[] = rowItems.map((item) => {
    let missedCount = 0;
    let doneCount = 0;
    const cells = report.days.map((day): GridCell => {
      const applies = day.items.some((candidate) => candidate.id === item.id);
      if (!applies) {
        // Explain why: a period day exemption reads "—", anything else is simply blank.
        return day.isPeriodDay && item.exemptOnPeriod
          ? { state: "exempt", display: "—" }
          : { state: "offDay", display: "" };
      }
      if (!day.entry) return { state: "noEntry", display: "·" };
      const result = day.outcomes.get(item.id);
      if (!result || result.outcome === "missed") {
        missedCount += 1;
        return { state: "missed", display: "✗" };
      }
      if (result.outcome === "done") doneCount += 1;
      if (item.inputType === "BOOLEAN" || item.inputType === "TEXT" || (tickOrCount(item) && tickOrCountShows(result.value) === "tick"))
        return { state: result.outcome, display: "✓" };
      const value = result.value ?? 0;
      return {
        state: result.outcome,
        display: `${toBn(value)}${item.unit ? `\n${item.unit}` : ""}`,
        title: `${toBn(value)} ${item.unit ?? ""}` + (result.books?.length ? ` — ${result.books.join(", ")}` : ""),
        books: result.books?.length ? result.books : undefined,
      };
    });
    return { item, cells, missedCount, doneCount, highlight: HIGHLIGHT_TITLE.test(item.titleBn) };
  });
  // Friday-only and specific-day amals go to the bottom of the table (catalogue order is kept otherwise).
  const isBottom = (row: GridRow) => row.item.specificDay !== null || row.item.category === "JUMUAH";
  rows.sort((a, b) => Number(isBottom(a)) - Number(isBottom(b)));

  const topMissed = rowItems
    .map((item) => ({
      titleBn: item.titleBn,
      count: report.missedByItem.get(item.id) ?? 0,
    }))
    .filter((row) => row.count > 0)
    .sort((a, b) => b.count - a.count)
    .slice(0, 3);

  return (
    <>
    {streak ? <PrayerStreakCard streak={streak} className="mb-4" /> : null}
    <GridView
      memberName={member.name}
      memberGender={member.gender}
      rangeLabel={rangeLabel}
      windowLabel={`${formatBanglaDate(report.days[0].date)} – ${formatBanglaDate(report.days[report.days.length - 1].date)}`}
      truncatedNote={
        truncated ? `সর্বশেষ ${toBn(MAX_ALL_DAYS)} দিন দেখানো হচ্ছে।` : null
      }
      columns={columns}
      rows={rows}
      summary={{
        totalDays: report.totalDays,
        enteredDays: report.enteredDays,
        completed: report.done,
        missed: report.missed,
        noEntryDays: report.noEntryDays,
        percent: report.percent,
        periodDays: report.periodDays,
        topMissed,
      }}
      isSelf={isSelf}
      memberId={member.id}
      comments={comments}
      canComment={canFeedback && !isSelf}
      viewerId={viewerId}
      canManage={canManage}
    />
    </>
  );
}
