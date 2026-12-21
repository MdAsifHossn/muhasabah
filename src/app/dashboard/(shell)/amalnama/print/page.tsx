import { Role } from "@prisma/client";
import { addDays, subDays } from "date-fns";
import { tickOrCount, tickOrCountShows } from "@/lib/amal-tick";
import type { CSSProperties } from "react";

import { PrintControls } from "@/components/amalnama/print-controls";
import { toBn, type ReportItem } from "@/components/amalnama/report-data";
import { weekdayShortLabels } from "@/components/amalnama/grid-view";
import { HiddenAmalnamaCard } from "@/components/amalnama/member-report";
import { EmptyState } from "@/components/design/empty-state";
import { loadMemberReport } from "@/lib/analytics";
import { bangladeshDateKey, formatBanglaDate, getBangladeshToday, startOfBangladeshDay } from "@/lib/dates";
import { canReview, requireUser } from "@/lib/permissions";
import { prisma } from "@/lib/prisma";
import { loadPrayerStreak } from "@/lib/streaks";

export const metadata = { title: "আমলনামা প্রিন্ট" };

const DAY_OPTIONS = [7, 14, 30] as const;
type Mode = "until" | "blank";

/** "off": the amal does not apply that day (e.g. a Friday amal on other days) — a plain gray cell. */
type Mark = { kind: "check" | "cross" | "dash" | "text" | "empty" | "off"; text?: string };

/** Straight black strokes drawn as SVG (a font's italic ✓ / ✗ prints crooked and thin). */
function Check() {
  return (
    <svg className="mark-svg" viewBox="0 0 12 12" aria-label="আদায়" role="img">
      <path d="M2 6.6 4.9 9.4 10.2 2.6" />
    </svg>
  );
}
function Cross() {
  return (
    <svg className="mark-svg" viewBox="0 0 12 12" aria-label="ছুটে গেছে" role="img">
      <path d="M2.6 2.6 9.4 9.4M9.4 2.6 2.6 9.4" />
    </svg>
  );
}

/** Prints / saves the khata as one black-and-white A4 portrait page: a row per amal, a column per day, like the paper khata. */
export default async function AmalnamaPrintPage({
  searchParams,
}: {
  searchParams: Promise<{ member?: string; days?: string; mode?: string; start?: string }>;
}) {
  const session = await requireUser();
  const params = await searchParams;
  const reviewer = canReview(session.user);
  const days = (DAY_OPTIONS.find((value) => String(value) === params.days) ?? 7) as (typeof DAY_OPTIONS)[number];
  const mode: Mode = params.mode === "blank" ? "blank" : "until";
  const startKey = typeof params.start === "string" && /^\d{4}-\d{2}-\d{2}$/.test(params.start) ? params.start : null;
  const requestedId = typeof params.member === "string" && /^[a-f\d]{24}$/i.test(params.member) ? params.member : null;
  // Only the member themselves, Ustadhji or an আমল-অ্যাডমিন may print a khata.
  const targetId = requestedId && reviewer ? requestedId : session.user.id;

  const member = await prisma.user.findUnique({
    where: { id: targetId },
    select: { id: true, name: true, role: true, gender: true, hideAmalnama: true, joinedAt: true, fatherName: true, husbandName: true },
  });
  if (!member) return <EmptyState title="সদস্য পাওয়া যায়নি" description="অন্য সদস্য বেছে আবার চেষ্টা করুন।" />;
  const isSelf = member.id === session.user.id;
  if (!isSelf && (member.hideAmalnama || member.role === Role.USTADH)) return <HiddenAmalnamaCard name={member.name} role={member.role} />;

  const today = startOfBangladeshDay(getBangladeshToday());
  const picked = startKey ? startOfBangladeshDay(new Date(`${startKey}T12:00:00+06:00`)) : null;
  // The sheet always has `days` columns. Without a chosen start it ends today; days that have not
  // happened yet (or have no entry) simply stay empty, like the paper khata.
  const from = mode === "blank" ? (picked ?? today) : (picked ?? subDays(today, days - 1));
  const to = addDays(from, days - 1);
  // "শুক্রবার থেকে": the Friday that opens this Friday–Thursday week.
  const fridayStart = bangladeshDateKey(subDays(today, (today.getDay() + 2) % 7));

  const { items, report } = await loadMemberReport(member, from, to);
  const controls = <PrintControls memberId={isSelf ? undefined : member.id} days={days} mode={mode} start={startKey} fridayStart={fridayStart} />;
  if (report.days.length === 0)
    return (
      <div className="mx-auto max-w-3xl space-y-4">
        {controls}
        <EmptyState title="এই সময়ে কোনো দিন নেই" description="সদস্য যোগ দেওয়ার পরের দিনগুলো এখানে আসবে।" />
      </div>
    );

  const blank = mode === "blank";
  const streak = blank ? null : await loadPrayerStreak(member);
  const usedIds = new Set(report.days.flatMap((day) => day.items.map((item) => item.id)));
  const rowItems: ReportItem[] = items.filter((item) => usedIds.has(item.id));
  // Friday-only and specific-day amals go to the bottom, as on the grid page.
  rowItems.sort((a, b) => Number(a.specificDay !== null || a.category === "JUMUAH") - Number(b.specificDay !== null || b.category === "JUMUAH"));

  const rows = rowItems.map((item) => {
    let done = 0;
    const marks = report.days.map((day): Mark => {
      const applies = day.items.some((candidate) => candidate.id === item.id);
      if (blank) return applies || item.specificDay === null ? { kind: "empty" } : { kind: "off" };
      if (!applies) return day.isPeriodDay && item.exemptOnPeriod ? { kind: "dash" } : { kind: "off" };
      if (!day.entry) return { kind: "empty" };
      const result = day.outcomes.get(item.id);
      if (!result || result.outcome === "missed") return { kind: "cross" };
      if (result.outcome === "done") done += 1;
      const numeric = item.inputType !== "BOOLEAN" && item.inputType !== "TEXT";
      if (tickOrCount(item)) return tickOrCountShows(result.value) === "tick" ? { kind: "check" } : { kind: "text", text: toBn(result.value ?? 0) };
      if (numeric && result.value) return { kind: "text", text: toBn(result.value) };
      return result.outcome === "partial" ? { kind: "text", text: "½" } : { kind: "check" };
    });
    return { item, marks, done };
  });

  // দ্বীনি বই: the books read on these days, once each, shown beside the comment box.
  const books = blank ? [] : [...new Map(report.days.flatMap((day) => [...day.outcomes.values()].flatMap((o) => o.books ?? [])).map((title) => [title.normalize("NFC").trim().toLowerCase(), title])).values()];

  const dense = report.days.length > 14 ? "dense" : report.days.length > 7 ? "medium" : "roomy";
  const first = report.days[0];
  const last = report.days[report.days.length - 1];
  const periodLabel = `${formatBanglaDate(first.date)} — ${formatBanglaDate(last.date)}`;
  // All amals must fit one A4 page: shrink rows when there are many (never taller than 7.5 mm).
  const rowMm = Math.max(4.6, Math.min(7.5, 190 / (rows.length + 1)));

  // পিতার নাম, or — for a woman who has one on file — স্বামীর নাম. A missing name stays a line to write on.
  const relation = member.gender === "FEMALE" && member.husbandName ? { label: "স্বামীর নাম", value: member.husbandName } : { label: "পিতার নাম", value: member.fatherName ?? "" };
  const streakLabel = streak?.label ?? "";

  return (
    <div className="mx-auto max-w-4xl space-y-4">
      {controls}

      <article className={`print-sheet print-${dense}`} style={{ "--row-h": `${rowMm}mm` } as CSSProperties} aria-label="আমলনামার খাতা">
        <header className="print-sheet__head">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/images/logo-mark.png" alt="" width={30} height={30} className="print-sheet__logo" />
          <strong>আমলনামা</strong>
          <span className="print-sheet__period">
            {periodLabel}
            <small>{toBn(report.days.length)} দিন</small>
          </span>
        </header>

        <div className="print-sheet__names">
          <p>
            <b>নাম:</b> <span className="print-sheet__line">{member.name}</span>
          </p>
          <p>
            <b>{relation.label}:</b> <span className="print-sheet__line">{relation.value}</span>
          </p>
        </div>

        {streak ? (
          <div className="print-sheet__streak">
            <span>
              {streakLabel}: <b>টানা {toBn(streak.current)} দিন চলছে</b>
            </span>
            <span>
              সর্বোচ্চ {toBn(streak.best)} দিন • আজ {toBn(streak.todayDone)}/{toBn(streak.todayTotal)} ওয়াক্ত
            </span>
          </div>
        ) : null}

        <table className="print-sheet__table">
          <thead>
            <tr>
              <th className="col-serial">ক্র.</th>
              <th className="col-name">আমল</th>
              {report.days.map((day) => (
                <th key={day.key}>
                  <span className="day-name">{weekdayShortLabels[day.weekday]}</span>
                  <span className="day-num">{toBn(Number(day.key.slice(8, 10)))}/{toBn(Number(day.key.slice(5, 7)))}</span>
                </th>
              ))}
              <th className="col-total">মোট</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((row, index) => (
              <tr key={row.item.id}>
                <td className="col-serial">{toBn(index + 1)}</td>
                <td className="col-name">{row.item.titleBn}</td>
                {row.marks.map((mark, cell) => (
                  <td key={cell} className={mark.kind === "off" ? "cell-off" : undefined}>
                    {mark.kind === "check" ? <Check /> : mark.kind === "cross" ? <Cross /> : mark.kind === "dash" ? <span className="mark-dash" /> : mark.kind === "text" ? <b className="mark-text">{mark.text}</b> : null}
                  </td>
                ))}
                <td className="col-total">{!blank && row.done > 0 ? toBn(row.done) : ""}</td>
              </tr>
            ))}
          </tbody>
          <tfoot>
            <tr>
              <td colSpan={2} className="col-name foot-label">
                দিনের সম্পন্নতা
              </td>
              {report.days.map((day) => (
                <td key={day.key} className="foot-cell">
                  {!blank && day.percent !== null ? `${toBn(day.percent)}%` : ""}
                </td>
              ))}
              <td className="col-total" />
            </tr>
          </tfoot>
        </table>

        <div className={books.length ? "print-sheet__bottom" : undefined}>
          <section className="print-sheet__comment">
            <b>উস্তাদজির মন্তব্য</b>
            <i />
            <i />
            <p>
              স্বাক্ষর: <span />
            </p>
          </section>
          {books.length ? (
            <section className="print-sheet__books">
              <b>দ্বীনি বই</b>
              <p>{books.join(", ")}</p>
            </section>
          ) : null}
        </div>
      </article>
    </div>
  );
}
