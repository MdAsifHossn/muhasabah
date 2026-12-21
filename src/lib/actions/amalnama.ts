"use server";

import { AmalInputType, BookStatus, DailyEntryStatus, Gender } from "@prisma/client";
import { addDays } from "date-fns";
import { revalidatePath, revalidateTag } from "next/cache";
import { z } from "zod";

import { getAmalCommentClient } from "@/components/amalnama/comment-db";
import { actionError } from "@/lib/action-error";
import { bookKey, cleanBookList, joinBookList, parseBookList, takesBooks } from "@/lib/amal-books";
import { applicableItems } from "@/lib/amal-rules";
import { TICK_VALUE, tickOrCount } from "@/lib/amal-tick";
import { findEntryForDay, getStorageCycle } from "@/lib/cycles";
import { bangladeshDateKey, formatBanglaDate, getBangladeshToday, getBangladeshWeekday, isWithinMemberEditWindow, MEMBER_EDIT_DAYS, startOfBangladeshDay } from "@/lib/dates";
import { notifyAmalnamaSubmitted, notifyStreakMilestone } from "@/lib/notifications";
import { canReview, isStaffRole, requireUser } from "@/lib/permissions";
import { loadFreshPrayerStreak, STREAK_CACHE_TAG } from "@/lib/streaks";
import { prisma } from "@/lib/prisma";
import { calculateAmalItemScore, calculateCompletionPercentage, calculateDailyMaximum } from "@/lib/scoring";

const entrySchema = z.object({
  intent: z.enum(["draft", "submit"]),
  personalNote: z.string().max(2000).optional(),
  day: z.enum(["today", "yesterday"]).default("today"),
  memberId: z.string().regex(/^[a-f\d]{24}$/i).optional(),
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional(),
});

function revalidateAmalnama() {
  // The cached streaks must reflect this save right away.
  revalidateTag(STREAK_CACHE_TAG, { expire: 0 });
  revalidatePath("/dashboard", "layout");
}

/**
 * The day a member may write: today, or yesterday (so an amal finished after
 * midnight — or a forgotten evening — can still be recorded). Amalnama is a
 * daily habit now — there is no cycle window to check.
 */
function resolveEntryDay(day: "today" | "yesterday") {
  const today = startOfBangladeshDay(getBangladeshToday());
  const date = day === "yesterday" ? startOfBangladeshDay(addDays(today, -1)) : today;
  return { date, weekday: getBangladeshWeekday(date) };
}

function resolveStaffEntryDay(value: string) {
  const parsed = new Date(`${value}T00:00:00+06:00`);
  if (Number.isNaN(parsed.getTime()) || bangladeshDateKey(parsed) !== value) throw actionError(400, "তারিখটি সঠিক নয়।");
  const date = startOfBangladeshDay(parsed);
  if (date.getTime() > startOfBangladeshDay(getBangladeshToday()).getTime()) throw actionError(400, "ভবিষ্যতের দিনের আমলনামা লেখা যাবে না।");
  return { date, weekday: getBangladeshWeekday(date) };
}

export async function saveDailyAmalnama(formData: FormData) {
  const session = await requireUser();
  const parsed = entrySchema.safeParse({
    intent: formData.get("intent"),
    personalNote: String(formData.get("personalNote") ?? ""),
    day: formData.get("day") || undefined,
    memberId: formData.get("memberId") || undefined,
    date: formData.get("date") || undefined,
  });
  if (!parsed.success) throw actionError(400, "জমা দেওয়া তথ্য সঠিক নয়।");

  const targetUserId = parsed.data.memberId ?? session.user.id;
  const isSelf = targetUserId === session.user.id;
  if (!isSelf && !isStaffRole(session.user.role)) throw actionError(403, "শুধু উস্তাদজি অন্য সদস্যের আমলনামা সম্পাদনা করতে পারবেন।");
  const staff = isStaffRole(session.user.role);

  // Staff may write any past day; a member only their own days from the last MEMBER_EDIT_DAYS days (checked on the server, not only in the UI).
  const { date, weekday } = parsed.data.date ? resolveStaffEntryDay(parsed.data.date) : resolveEntryDay(parsed.data.day);
  if (parsed.data.date && !staff && !isWithinMemberEditWindow(date)) throw actionError(403, `শুধু গত ${MEMBER_EDIT_DAYS} দিনের আমলনামা সম্পাদনা করা যায়।`);
  const [viewer, allItems, existing] = await Promise.all([
    prisma.user.findUnique({ where: { id: targetUserId }, select: { gender: true, hideAmalnama: true, role: true, joinedAt: true } }),
    prisma.amalItem.findMany({ where: { isActive: true }, orderBy: { order: "asc" } }),
    findEntryForDay(targetUserId, date),
  ]);
  if (!viewer) throw actionError(404, "সদস্যটি পাওয়া যায়নি।");
  if (!isSelf && (viewer.hideAmalnama || viewer.role === "USTADH")) {
    throw actionError(403, "এই সদস্যের আমলনামা গোপন রয়েছে — সম্পাদনা করা যাবে না।");
  }
  if (existing?.status === DailyEntryStatus.LOCKED && !isStaffRole(session.user.role)) throw actionError(403, "এই দিনের আমলনামা লক করা হয়েছে — আর পরিবর্তন করা যাবে না।");

  const isPeriodDay = existing?.isPeriodDay ?? false;
  const items = applicableItems(allItems, { gender: viewer?.gender ?? Gender.OTHER, weekday, isPeriodDay, date });
  const previous = new Map((existing?.responses ?? []).map((response) => [response.amalItemId, response]));
  const pickedBooks: string[] = [];
  const responses = items.map((item) => {
    const raw = formData.get(`item_${item.id}`);
    const value =
      item.inputType === AmalInputType.BOOLEAN
        ? raw === "on" || raw === "true"
        : tickOrCount(item) && raw === TICK_VALUE
          ? true
          : item.inputType === AmalInputType.TEXT
          ? String(raw ?? "").trim()
          : Math.min(100000, Math.max(0, Number.isFinite(Number(raw ?? 0)) ? Number(raw ?? 0) : 0));
    const score = calculateAmalItemScore(item, value);
    // দ্বীনি বই পাঠ: the books read that day ride along with the page count. An older app that does not send
    // the field keeps what was saved before.
    let books: string | undefined;
    if (takesBooks(item)) {
      const field = `books_${item.id}`;
      books = formData.has(field) ? joinBookList(cleanBookList(String(formData.get(field) ?? "").split("\n"))) : (previous.get(item.id)?.valueText ?? undefined);
      pickedBooks.push(...parseBookList(books));
    }
    return {
      amalItemId: item.id,
      valueBoolean: typeof value === "boolean" ? value : undefined,
      valueNumber: typeof value === "number" ? value : undefined,
      valueText: typeof value === "string" ? value : books,
      score,
      maxScore: item.points,
    };
  });
  const totalScore = Math.round(responses.reduce((sum, response) => sum + response.score, 0) * 100) / 100;
  // Answers for amals hidden today (e.g. prayers on a ওজর day) stay stored but unscored.
  const shownIds = new Set(items.map((item) => item.id));
  const keptResponses = [...responses, ...(existing?.responses ?? []).filter((response) => !shownIds.has(response.amalItemId))];
  const maxPossibleScore = calculateDailyMaximum(items);
  const requestedStatus = parsed.data.intent === "submit" ? DailyEntryStatus.SUBMITTED : DailyEntryStatus.DRAFT;
  // A submitted day stays submitted when the member later saves a correction as draft.
  const status = existing?.status === DailyEntryStatus.SUBMITTED || existing?.status === DailyEntryStatus.LOCKED ? existing.status : requestedStatus;
  const completionPercentage = calculateCompletionPercentage(totalScore, maxPossibleScore);
  const submittedAt = status === DailyEntryStatus.SUBMITTED ? (existing?.submittedAt ?? new Date()) : null;

  const data = { responses: keptResponses, totalScore, maxPossibleScore, completionPercentage, personalNote: parsed.data.personalNote || null, status, submittedAt };
  if (existing) await prisma.dailyAmalEntry.update({ where: { id: existing.id }, data });
  else {
    const cycle = await getStorageCycle(session.user.id);
    await prisma.dailyAmalEntry.create({ data: { userId: targetUserId, cycleId: cycle.id, date, isPeriodDay: false, ...data } });
  }
  if (pickedBooks.length) await rememberBooks(targetUserId, pickedBooks);

  // Tell Ustadhji when a member's takbir-e-ula / awwal-waqt streak reaches 40, 80, 120 … days,
  // and Ustadhji + আমল-অ্যাডমিনদের when a day is submitted for the first time (a hidden amalnama never notifies).
  if (isSelf && viewer.role === "MEMBER" && !viewer.hideAmalnama) {
    const firstSubmit = status === DailyEntryStatus.SUBMITTED && existing?.status !== DailyEntryStatus.SUBMITTED && existing?.status !== DailyEntryStatus.LOCKED;
    if (firstSubmit) await notifyAmalnamaSubmitted({ memberId: targetUserId, memberName: session.user.name, dateKey: bangladeshDateKey(date), dateLabel: formatBanglaDate(date), percent: completionPercentage });
    try {
      const streak = await loadFreshPrayerStreak({ id: targetUserId, gender: viewer.gender, joinedAt: viewer.joinedAt });
      if (streak) await notifyStreakMilestone({ memberId: targetUserId, memberName: session.user.name, streak: streak.current, label: streak.label });
    } catch (error) {
      console.error("streak milestone check failed", error);
    }
  }

  revalidateAmalnama();
}

/**
 * Member-owned মাসিক toggle for today / yesterday. Women only, reversible.
 * Turning it on drops the prayer/fasting amals (`exemptOnPeriod`) from that
 * day's stored entry so the day is never counted as missed for them.
 */
export async function setPeriodDay(day: "today" | "yesterday" = "today") {
  return setPeriodDayForMember(day);
}

export async function setPeriodDayForMember(day: "today" | "yesterday" = "today", memberId?: string) {
  const session = await requireUser();
  const targetUserId = memberId ?? session.user.id;
  if (targetUserId !== session.user.id && !isStaffRole(session.user.role)) throw actionError(403, "শুধু উস্তাদজি অন্য সদস্যের এই হিসাব পরিবর্তন করতে পারবেন।");
  const viewer = await prisma.user.findUnique({ where: { id: targetUserId }, select: { gender: true, hideAmalnama: true, role: true } });
  if (viewer && targetUserId !== session.user.id && (viewer.hideAmalnama || viewer.role === "USTADH")) throw actionError(403, "এই সদস্যের আমলনামা গোপন রয়েছে — পরিবর্তন করা যাবে না।");
  if (viewer?.gender !== Gender.FEMALE) throw actionError(403, "এই সেটিং শুধুমাত্র নারী সদস্যদের জন্য প্রযোজ্য।");

  const { date, weekday } = resolveEntryDay(day === "yesterday" ? "yesterday" : "today");
  const existing = await findEntryForDay(targetUserId, date);
  if (existing?.status === DailyEntryStatus.LOCKED && targetUserId === session.user.id) throw actionError(403, "এই দিনের আমলনামা লক করা হয়েছে।");
  const next = !existing?.isPeriodDay;

  const allItems = await prisma.amalItem.findMany({ where: { isActive: true }, orderBy: { order: "asc" } });
  const items = applicableItems(allItems, { gender: viewer.gender, weekday, isPeriodDay: next, date });
  const ids = new Set(items.map((item) => item.id));
  // Keep every stored answer (so switching the ওজর day off restores the
  // prayer ticks); only the applicable ones are scored.
  const responses = existing?.responses ?? [];
  const totalScore = responses.filter((response) => ids.has(response.amalItemId)).reduce((sum, response) => sum + response.score, 0);
  const maxPossibleScore = calculateDailyMaximum(items);
  const data = { isPeriodDay: next, responses, totalScore, maxPossibleScore, completionPercentage: calculateCompletionPercentage(totalScore, maxPossibleScore) };

  if (existing) await prisma.dailyAmalEntry.update({ where: { id: existing.id }, data });
  else {
    const cycle = await getStorageCycle(session.user.id);
    await prisma.dailyAmalEntry.create({ data: { userId: targetUserId, cycleId: cycle.id, date, status: DailyEntryStatus.DRAFT, ...data } });
  }

  revalidateAmalnama();
  return { isPeriodDay: next, dateKey: bangladeshDateKey(date) };
}

/** Ustadhji can remove any member's daily entry, including a locked one. */
export async function deleteDailyAmalnama(entryId: string) {
  const session = await requireUser();
  if (!isStaffRole(session.user.role)) throw actionError(403, "শুধু উস্তাদজি আমলনামা মুছতে পারবেন।");
  if (!/^[a-f\d]{24}$/i.test(entryId)) throw actionError(400, "এন্ট্রি ID সঠিক নয়।");
  const entry = await prisma.dailyAmalEntry.findUnique({ where: { id: entryId }, select: { id: true, userId: true, user: { select: { hideAmalnama: true } } } });
  if (!entry) throw actionError(404, "এই দিনের আমলনামা পাওয়া যায়নি।");
  if (entry.userId !== session.user.id && entry.user?.hideAmalnama) throw actionError(403, "এই সদস্যের আমলনামা গোপন রয়েছে।");
  await prisma.dailyAmalEntry.delete({ where: { id: entry.id } });
  revalidateAmalnama();
}

const commentSchema = z.object({ memberId: z.string().regex(/^[a-f\d]{24}$/i), comment: z.string().trim().min(2).max(1000) });

/** Ustadh / আমল-অ্যাডমিন feedback on a member's Amalnama. Other members can read, never write. */
export async function addAmalComment(formData: FormData) {
  const session = await requireUser();
  if (!canReview(session.user)) throw actionError(403, "শুধুমাত্র অ্যাডমিন ও উস্তাদজি মন্তব্য রাখতে পারবেন।");
  const parsed = commentSchema.safeParse({ memberId: formData.get("memberId"), comment: formData.get("comment") });
  if (!parsed.success) throw actionError(400, "মন্তব্যটি সঠিক নয়। অন্তত ২ অক্ষর লিখুন।");

  const member = await prisma.user.findUnique({ where: { id: parsed.data.memberId }, select: { id: true, hideAmalnama: true, role: true } });
  if (!member) throw actionError(404, "সদস্যটি পাওয়া যায়নি।");
  if (member.hideAmalnama) throw actionError(403, "সদস্যটি তার আমলনামা লুকিয়ে রেখেছেন — মন্তব্য রাখা যাচ্ছে না।");
  // An আমল-অ্যাডমিন comments only on other members (never on themself or Ustadhji).
  if (!isStaffRole(session.user.role) && (member.id === session.user.id || member.role !== "MEMBER")) throw actionError(403, "শুধু অন্য সদস্যদের আমলনামায় মন্তব্য রাখা যায়।");

  const client = getAmalCommentClient();
  await client.amalComment.create({ data: { memberId: member.id, authorId: session.user.id, comment: parsed.data.comment } });
  revalidatePath("/dashboard", "layout");
}

/** Author (or an admin) removes a comment. */
export async function deleteAmalComment(commentId: string) {
  const session = await requireUser();
  if (!/^[a-f\d]{24}$/i.test(commentId)) throw actionError(400, "মন্তব্য ID সঠিক নয়।");
  const client = getAmalCommentClient();
  const comment = await client.amalComment.findUnique({ where: { id: commentId }, select: { authorId: true } });
  if (!comment) throw actionError(404, "মন্তব্যটি পাওয়া যায়নি।");
  if (comment.authorId !== session.user.id && !isStaffRole(session.user.role)) throw actionError(403, "এই মন্তব্য মুছে ফেলার অনুমতি নেই।");
  await client.amalComment.delete({ where: { id: commentId } });
  revalidatePath("/dashboard", "layout");
}

/** Adds the books picked on a day to the member's own book list — a book already there is never added again. */
async function rememberBooks(userId: string, titles: string[]) {
  const mine = await prisma.book.findMany({ where: { userId }, select: { title: true } });
  const known = new Set(mine.map((book) => bookKey(book.title)));
  const fresh = cleanBookList(titles).filter((title) => !known.has(bookKey(title)));
  for (const title of fresh) await prisma.book.create({ data: { userId, title, status: BookStatus.READING } });
  if (fresh.length) revalidatePath("/dashboard/books");
}
