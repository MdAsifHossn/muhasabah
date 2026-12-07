import { Role } from "@prisma/client";
import { addDays, subDays } from "date-fns";

import { PrintControls } from "@/components/amalnama/print-controls";
import { toBn, type ReportItem } from "@/components/amalnama/report-data";
import { weekdayShortLabels } from "@/components/amalnama/grid-view";
import { HiddenAmalnamaCard } from "@/components/amalnama/member-report";
import { EmptyState } from "@/components/design/empty-state";
import { loadMemberReport } from "@/lib/analytics";
import { bangladeshDateKey, formatBanglaDate, getBangladeshToday, startOfBangladeshDay } from "@/lib/dates";
import { canReview, requireUser } from "@/lib/permissions";
import { prisma } from "@/lib/prisma";

export const metadata = { title: "আমলনামা প্রিন্ট" };

const DAY_OPTIONS = [7, 14, 30] as const;
type Mode = "until" | "blank";

type Mark = { text: string; tone: "done" | "partial" | "missed" | "exempt" | "" };

/** Prints / saves the khata as one A4 portrait page: a row per amal, a column per day, like the paper khata. */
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
    select: { id: true, name: true, role: true, gender: true, hideAmalnama: true, joinedAt: true },
  });
  if (!member) return <EmptyState title="সদস্য পাওয়া যায়নি" description="অন্য সদস্য বেছে আবার চেষ্টা করুন।" />;
  const isSelf = member.id === session.user.id;
  if (!isSelf && (member.hideAmalnama || member.role === Role.USTADH)) return <HiddenAmalnamaCard name={member.name} role={member.role} />;

  const today = startOfBangladeshDay(getBangladeshToday());
  const todayKey = bangladeshDateKey(today);
  const picked = startKey ? startOfBangladeshDay(new Date(`${startKey}T12:00:00+06:00`)) : null;
  let from: Date;
  let to: Date;
  if (mode === "blank") {
    from = picked ?? today;
    to = addDays(from, days - 1);
  } else if (picked && picked.getTime() <= today.getTime()) {
    from = picked;
    const end = addDays(picked, days - 1);
    to = end.getTime() > today.getTime() ? today : end;
  } else {
    to = today;
    from = subDays(today, days - 1);
  }

  const { items, report } = await loadMemberReport(member, from, to);
  const controls = <PrintControls memberId={isSelf ? undefined : member.id} days={days} mode={mode} start={startKey} todayKey={todayKey} />;
  if (report.days.length === 0)
    return (
      <div className="mx-auto max-w-3xl space-y-4">
        {controls}
        <EmptyState title="এই সময়ে কোনো দিন নেই" description="সদস্য যোগ দেওয়ার পরের দিনগুলো এখানে আসবে।" />
      </div>
    );

  const blank = mode === "blank";
  const usedIds = new Set(report.days.flatMap((day) => day.items.map((item) => item.id)));
  const rowItems: ReportItem[] = items.filter((item) => usedIds.has(item.id));
  // Friday-only and specific-day amals go to the bottom, as on the grid page.
  rowItems.sort((a, b) => Number(a.specificDay !== null || a.category === "JUMUAH") - Number(b.specificDay !== null || b.category === "JUMUAH"));

  const rows = rowItems.map((item) => {
    let done = 0;
    const marks = report.days.map((day): Mark => {
      if (blank) return { text: "", tone: "" };
      if (!day.items.some((candidate) => candidate.id === item.id)) return day.isPeriodDay && item.exemptOnPeriod ? { text: "—", tone: "exempt" } : { text: "", tone: "" };
      if (!day.entry) return { text: "", tone: "" };
      const result = day.outcomes.get(item.id);
      if (!result || result.outcome === "missed") return { text: "✗", tone: "missed" };
      if (result.outcome === "done") done += 1;
      const numeric = item.inputType !== "BOOLEAN" && item.inputType !== "TEXT";
      const text = numeric && result.value ? toBn(result.value) : result.outcome === "partial" ? "½" : "✓";
      return { text, tone: result.outcome === "done" ? "done" : "partial" };
    });
    return { item, marks, done };
  });

  const dense = report.days.length > 14 ? "dense" : report.days.length > 7 ? "medium" : "roomy";
  const periodLabel = `${formatBanglaDate(report.days[0].date)} — ${formatBanglaDate(report.days[report.days.length - 1].date)}`;

  return (
    <div className="mx-auto max-w-4xl space-y-4">
      {controls}

      <article className={`print-sheet print-${dense}`} aria-label="আমলনামার খাতা">
        <header className="print-sheet__band">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/images/logo-mark.png" alt="" width={44} height={44} className="print-sheet__logo" />
          <div className="print-sheet__title">
            <strong>আমলনামা</strong>
            <span>প্রতিদিনের আমলের হিসাব</span>
          </div>
          <div className="print-sheet__period">
            <strong>{periodLabel}</strong>
            <span>{toBn(report.days.length)} দিন</span>
          </div>
        </header>

        <div className="print-sheet__names">
          <p>
            <b>নাম:</b> <span className="print-sheet__line">{member.name}</span>
          </p>
          <p>
            <b>উস্তাদজির স্বাক্ষর:</b> <span className="print-sheet__line" />
          </p>
        </div>

        <table className="print-sheet__table">
          <thead>
            <tr>
              <th className="col-serial">ক্র.</th>
              <th className="col-name">আমল</th>
              {report.days.map((day) => (
                <th key={day.key} className={day.weekday === "FRIDAY" ? "is-friday" : undefined}>
                  <span className="day-num">{toBn(Number(day.key.slice(8, 10)))}</span>
                  <span className="day-name">{weekdayShortLabels[day.weekday]}</span>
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
                  <td key={cell} className={`${report.days[cell].weekday === "FRIDAY" ? "is-friday " : ""}${mark.tone ? `mark-${mark.tone}` : ""}`}>
                    {mark.text}
                  </td>
                ))}
                <td className="col-total mark-done">{!blank && row.done > 0 ? toBn(row.done) : ""}</td>
              </tr>
            ))}
          </tbody>
          <tfoot>
            <tr>
              <td colSpan={2} className="col-name foot-label">
                দিনের সম্পন্নতা
              </td>
              {report.days.map((day) => (
                <td key={day.key} className={`foot-cell ${day.percent === null || blank ? "" : day.percent >= 80 ? "mark-done" : day.percent >= 50 ? "mark-partial" : "mark-missed"}`}>
                  {!blank && day.percent !== null ? `${toBn(day.percent)}%` : ""}
                </td>
              ))}
              <td className="col-total" />
            </tr>
          </tfoot>
        </table>

        <section className="print-sheet__notes">
          <b>মন্তব্য / নিজের আমলনামা</b>
          <i />
          <i />
          <i />
        </section>

        <footer className="print-sheet__foot">
          <span>
            <em className="mark-done">✓ বা সংখ্যা = আদায়</em> <em className="mark-partial">½ = আংশিক</em> <em className="mark-missed">✗ = ছুটে গেছে</em> <em className="mark-exempt">— = ওজর</em>
          </span>
          <span>আমলনামা • amalnama.vercel.app</span>
        </footer>
      </article>
    </div>
  );
}
