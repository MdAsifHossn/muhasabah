import { AmalAudience, Gender, Role } from "@prisma/client";

import { fcmToUsers, type FcmKind } from "@/lib/fcm";
import { prisma } from "@/lib/prisma";

/**
 * In-app notifications. Deliberately limited to four things:
 *  - a new chat message (to the other side of the thread),
 *  - a new notice from Ustadhji (to its audience),
 *  - a prayer-streak milestone (to Ustadhji) — every 40 days of unbroken
 *    তাকবীরে উলা / আউয়াল ওয়াক্ত,
 *  - a member submitting their daily amalnama (to Ustadhji and the আমল-অ্যাডমিনরা) —
 *    once per member per day, never for a hidden amalnama. Not submitting notifies no one.
 *
 * Every helper is best-effort: a failed notification must never break the
 * action (sending a message, posting a notice, saving an amalnama) it hangs off.
 */
export type NotificationKind = "MESSAGE" | "NOTICE" | "STREAK" | "SUBMIT" | "REVIEW";

type Draft = { kind: NotificationKind; title: string; body: string; href: string };
/** Group chat shows as MESSAGE in the bell but is its own kind for the app. */
type Extra = { pushKind?: FcmKind };

/** One streak notification per this many days. */
export const STREAK_MILESTONE_EVERY = 40;

async function upsertFor(userIds: string[], draft: Draft, keyOf: (userId: string) => string, extra: Extra = {}) {
  await Promise.allSettled(
    userIds.map((userId) => {
      const dedupeKey = keyOf(userId);
      return prisma.notification.upsert({
        where: { userId_dedupeKey: { userId, dedupeKey } },
        create: { userId, dedupeKey, readAt: null, ...draft },
        // A repeat (e.g. another chat message in the same thread) refreshes the single entry and marks it unread again.
        update: { ...draft, readAt: null, createdAt: new Date() },
      });
    }),
  );
  // App devices get the same thing as a push (prayer reminders are NOT sent from here: the app schedules those itself).
  void fcmToUsers(userIds, { title: draft.title, body: draft.body, url: draft.href, kind: extra.pushKind ?? draft.kind });
}

const preview = (text: string, max = 90) => (text.length > max ? `${text.slice(0, max).trimEnd()}…` : text);

async function activeStaffIds(exceptId?: string) {
  const staff = await prisma.user.findMany({ where: { role: Role.USTADH, isActive: true, ...(exceptId ? { id: { not: exceptId } } : {}) }, select: { id: true } });
  return staff.map((user) => user.id);
}

/** Everyone who reviews Amalnama: active Ustadhji + active আমল-অ্যাডমিন members. */
async function activeReviewerIds(exceptId?: string) {
  const reviewers = await prisma.user.findMany({
    where: { isActive: true, OR: [{ role: Role.USTADH }, { role: Role.MEMBER, amalAdmin: true }], ...(exceptId ? { id: { not: exceptId } } : {}) },
    select: { id: true },
  });
  return reviewers.map((user) => user.id);
}

export async function notifyNewMessage(input: { memberId: string; senderId: string; senderName: string; fromStaff: boolean; fromUstadh?: boolean; body: string }) {
  try {
    const draft = { kind: "MESSAGE" as const, body: preview(input.body) };
    if (input.fromStaff) {
      const title = input.fromUstadh === false ? `${input.senderName} (অ্যাডমিন) বার্তা পাঠিয়েছেন` : "উস্তাদজির নতুন বার্তা";
      await upsertFor([input.memberId], { ...draft, title, href: "/dashboard/messages" }, () => `thread:${input.memberId}:staff`);
    } else {
      const staffIds = await activeReviewerIds(input.senderId);
      await upsertFor(staffIds, { ...draft, title: `${input.senderName} বার্তা পাঠিয়েছেন`, href: `/dashboard/ustad/messages/${input.memberId}` }, () => `thread:${input.memberId}:member`);
    }
  } catch (error) {
    console.error("notifyNewMessage failed", error);
  }
}

export async function notifyNewNotice(input: { noticeId: string; authorId: string; title: string; audience: AmalAudience }) {
  try {
    const gender = input.audience === AmalAudience.MALE ? Gender.MALE : input.audience === AmalAudience.FEMALE ? Gender.FEMALE : undefined;
    const members = await prisma.user.findMany({
      where: { role: Role.MEMBER, isActive: true, id: { not: input.authorId }, ...(gender ? { gender } : {}) },
      select: { id: true },
    });
    await upsertFor(members.map((member) => member.id), { kind: "NOTICE", title: "নতুন নোটিশ", body: preview(input.title), href: "/dashboard/notices" }, () => `notice:${input.noticeId}`);
  } catch (error) {
    console.error("notifyNewNotice failed", error);
  }
}

/** Called after a member saves their amalnama: tells Ustadhji when the running streak hits a milestone. */
export async function notifyStreakMilestone(input: { memberId: string; memberName: string; streak: number; label: string }) {
  if (input.streak <= 0 || input.streak % STREAK_MILESTONE_EVERY !== 0) return;
  try {
    const bnDays = input.streak.toLocaleString("bn-BD");
    await upsertFor(
      await activeStaffIds(input.memberId),
      { kind: "STREAK", title: `${input.memberName} — টানা ${bnDays} দিন ${input.label}`, body: `পাঁচ ওয়াক্তেই ${input.label} ধরে রেখে ${bnDays} দিন পূর্ণ করেছেন। মাশাআল্লাহ — একটু উৎসাহ দিন।`, href: `/dashboard/ustad/messages/${input.memberId}` },
      () => `streak:${input.memberId}:${input.streak}`,
    );
  } catch (error) {
    console.error("notifyStreakMilestone failed", error);
  }
}

/** Called when a member submits a day's amalnama for the first time: tells Ustadhji and the আমল-অ্যাডমিনরা. */
export async function notifyAmalnamaSubmitted(input: { memberId: string; memberName: string; dateKey: string; dateLabel: string; percent: number }) {
  try {
    await upsertFor(
      await activeReviewerIds(input.memberId),
      { kind: "SUBMIT", title: `${input.memberName} আমলনামা জমা দিয়েছেন`, body: `${input.dateLabel} • ${Math.round(input.percent).toLocaleString("bn-BD")}% সম্পন্ন`, href: `/dashboard/amalnama/grid?member=${input.memberId}&days=7` },
      () => `submit:${input.memberId}:${input.dateKey}`,
    );
  } catch (error) {
    console.error("notifyAmalnamaSubmitted failed", error);
  }
}

/** Everyone in the group except the sender: one refreshed bell entry per group. */
export async function notifyGroupMessage(input: { groupId: string; groupName: string; senderId: string; senderName: string; memberIds: string[]; body: string }) {
  try {
    const recipients = input.memberIds.filter((id) => id !== input.senderId);
    await upsertFor(recipients, { kind: "MESSAGE", title: `${input.groupName} — ${input.senderName}`, body: preview(input.body), href: `/dashboard/groups?group=${input.groupId}` }, () => `group:${input.groupId}`, { pushKind: "GROUP" });
  } catch (error) {
    console.error("notifyGroupMessage failed", error);
  }
}

export async function notifyGroupAdded(input: { groupId: string; groupName: string; byName: string; userIds: string[] }) {
  if (!input.userIds.length) return;
  try {
    await upsertFor(input.userIds, { kind: "MESSAGE", title: "নতুন গ্রুপে যোগ হয়েছেন", body: `${input.byName} আপনাকে "${input.groupName}" গ্রুপে যোগ করেছেন`, href: `/dashboard/groups?group=${input.groupId}` }, () => `group:${input.groupId}`, { pushKind: "GROUP" });
  } catch (error) {
    console.error("notifyGroupAdded failed", error);
  }
}

/** A review written for a member (only when it is shown to them). */
export async function notifyReview(input: { memberId: string; reviewerId: string; reviewerName: string; comment: string }) {
  try {
    await upsertFor([input.memberId], { kind: "REVIEW", title: `${input.reviewerName} আপনার জন্য মতামত লিখেছেন`, body: preview(input.comment), href: "/dashboard/reviews" }, () => `review:${input.reviewerId}`);
  } catch (error) {
    console.error("notifyReview failed", error);
  }
}
