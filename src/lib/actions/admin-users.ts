"use server";

import { Gender, Prisma, Role } from "@prisma/client";
import { hashPassword } from "better-auth/crypto";
import { revalidatePath } from "next/cache";
import { z } from "zod";

import { isStaffRole, requireAdmin } from "@/lib/permissions";
import { prisma } from "@/lib/prisma";

export type UserActionResult = { success: boolean; message: string };

const objectId = z.string().regex(/^[a-f\d]{24}$/i);
/** Only পুরুষ / নারী can be assigned. Legacy `OTHER` rows are flagged in the UI so an admin can fix them. */
const assignableGender = z.enum([Gender.MALE, Gender.FEMALE], { message: "লিঙ্গ নির্বাচন করুন — পুরুষ বা নারী।" });
const password = z.string().min(8, "পাসওয়ার্ড কমপক্ষে ৮ অক্ষরের হতে হবে।").max(128);

const baseUserSchema = z.object({
  name: z.string().trim().min(2, "নাম কমপক্ষে ২ অক্ষরের হতে হবে।").max(100),
  email: z.string().trim().toLowerCase().email("সঠিক ইমেইল দিন।").max(160),
  role: z.enum([Role.MEMBER, Role.USTADH]),
  gender: assignableGender,
  isActive: z.boolean(),
});

function messageFromError(error: unknown) {
  if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002") return "এই ইমেইল দিয়ে ইতিমধ্যে একটি অ্যাকাউন্ট আছে।";
  return error instanceof Error ? error.message : "কাজটি সম্পন্ন করা যায়নি।";
}

function refreshUsers() {
  revalidatePath("/dashboard", "layout");
}

/** At least one active Ustadh must always remain, or nobody could manage the system. */
async function wouldLeaveNoAdmin(userId: string) {
  const others = await prisma.user.count({ where: { role: Role.USTADH, isActive: true, id: { not: userId } } });
  return others === 0;
}

function readUserForm(formData: FormData) {
  return {
    name: formData.get("name"),
    email: formData.get("email"),
    role: formData.get("role"),
    gender: formData.get("gender"),
    isActive: formData.get("isActive") === "on",
  };
}

export async function createManagedUser(formData: FormData): Promise<UserActionResult> {
  await requireAdmin();
  const parsed = baseUserSchema.extend({ password }).safeParse({ ...readUserForm(formData), password: formData.get("password") });
  if (!parsed.success) return { success: false, message: parsed.error.issues[0]?.message ?? "তথ্য সঠিক নয়।" };

  try {
    if (await prisma.user.findUnique({ where: { email: parsed.data.email }, select: { id: true } }))
      return { success: false, message: "এই ইমেইল দিয়ে ইতিমধ্যে একটি অ্যাকাউন্ট আছে।" };
    const hashed = await hashPassword(parsed.data.password);
    await prisma.$transaction(async (tx) => {
      const user = await tx.user.create({
        data: { name: parsed.data.name, email: parsed.data.email, role: parsed.data.role, gender: parsed.data.gender, isActive: parsed.data.isActive, emailVerified: true },
      });
      await tx.account.create({ data: { accountId: user.id, providerId: "credential", userId: user.id, password: hashed } });
    });
    refreshUsers();
    return { success: true, message: "নতুন ব্যবহারকারী তৈরি হয়েছে।" };
  } catch (error) {
    return { success: false, message: messageFromError(error) };
  }
}

export async function updateManagedUser(formData: FormData): Promise<UserActionResult> {
  const session = await requireAdmin();
  const parsed = baseUserSchema.extend({ userId: objectId }).safeParse({ ...readUserForm(formData), userId: formData.get("userId") });
  if (!parsed.success) return { success: false, message: parsed.error.issues[0]?.message ?? "তথ্য সঠিক নয়।" };
  const { userId, ...data } = parsed.data;
  if (userId === session.user.id && (!isStaffRole(data.role) || !data.isActive))
    return { success: false, message: "নিজের উস্তাদজি রোল বা সক্রিয় অবস্থা পরিবর্তন করা যাবে না।" };

  try {
    const user = await prisma.user.findUnique({ where: { id: userId }, select: { id: true, role: true, isActive: true } });
    if (!user) return { success: false, message: "ব্যবহারকারী পাওয়া যায়নি।" };
    const emailOwner = await prisma.user.findUnique({ where: { email: data.email }, select: { id: true } });
    if (emailOwner && emailOwner.id !== userId) return { success: false, message: "এই ইমেইল অন্য একটি অ্যাকাউন্টে ব্যবহৃত হচ্ছে।" };
    const losesStaff = isStaffRole(user.role) && user.isActive && (!isStaffRole(data.role) || !data.isActive);
    if (losesStaff && (await wouldLeaveNoAdmin(userId))) return { success: false, message: "অন্তত একজন সক্রিয় উস্তাদজি থাকতে হবে।" };

    await prisma.$transaction(async (tx) => {
      await tx.user.update({ where: { id: userId }, data });
      // A deactivated account is signed out everywhere immediately.
      if (!data.isActive) await tx.session.deleteMany({ where: { userId } });
    });
    refreshUsers();
    return { success: true, message: "ব্যবহারকারীর তথ্য আপডেট হয়েছে।" };
  } catch (error) {
    return { success: false, message: messageFromError(error) };
  }
}

/** Ustadhji lets a member create groups and add people to them (or takes it back). Ustadhji themselves always can. */
export async function setGroupCreator(userId: string, allowed: boolean): Promise<UserActionResult> {
  await requireAdmin();
  const id = objectId.safeParse(userId);
  if (!id.success) return { success: false, message: "ব্যবহারকারী ID সঠিক নয়।" };
  try {
    const user = await prisma.user.findUnique({ where: { id: id.data }, select: { role: true, name: true } });
    if (!user) return { success: false, message: "ব্যবহারকারী পাওয়া যায়নি।" };
    if (isStaffRole(user.role)) return { success: false, message: "উস্তাদজি সবসময়ই গ্রুপ তৈরি করতে পারেন।" };
    await prisma.user.update({ where: { id: id.data }, data: { groupCreator: Boolean(allowed) } });
    refreshUsers();
    return { success: true, message: allowed ? `${user.name} এখন গ্রুপ তৈরি ও সদস্য যোগ করতে পারবেন।` : `${user.name} এর গ্রুপ তৈরির অনুমতি সরানো হয়েছে।` };
  } catch (error) {
    return { success: false, message: messageFromError(error) };
  }
}

/**
 * Ustadhji makes a member an আমল-অ্যাডমিন (or takes it back): they stay a member, but can also see every
 * member's Amalnama (not hidden ones), write reviews / comments and get a notification on each submission.
 * No system powers — users, roles, passwords, cycles, amal items, notices and settings stay Ustadhji-only.
 */
export async function setAmalAdmin(userId: string, allowed: boolean): Promise<UserActionResult> {
  await requireAdmin();
  const id = objectId.safeParse(userId);
  if (!id.success) return { success: false, message: "ব্যবহারকারী ID সঠিক নয়।" };
  try {
    const user = await prisma.user.findUnique({ where: { id: id.data }, select: { role: true, name: true } });
    if (!user) return { success: false, message: "ব্যবহারকারী পাওয়া যায়নি।" };
    if (isStaffRole(user.role)) return { success: false, message: "উস্তাদজির কাছে এই ক্ষমতা সবসময়ই আছে।" };
    await prisma.user.update({ where: { id: id.data }, data: { amalAdmin: Boolean(allowed) } });
    refreshUsers();
    return { success: true, message: allowed ? `${user.name} এখন অ্যাডমিন — সব সদস্যের আমলনামা দেখতে ও মতামত দিতে পারবেন।` : `${user.name} এর অ্যাডমিন ক্ষমতা সরানো হয়েছে।` };
  } catch (error) {
    return { success: false, message: messageFromError(error) };
  }
}

/** Admin sets a new password; the user is signed out of every device. */
export async function resetManagedUserPassword(formData: FormData): Promise<UserActionResult> {
  await requireAdmin();
  const parsed = z.object({ userId: objectId, password }).safeParse({ userId: formData.get("userId"), password: formData.get("password") });
  if (!parsed.success) return { success: false, message: parsed.error.issues[0]?.message ?? "তথ্য সঠিক নয়।" };
  try {
    const user = await prisma.user.findUnique({ where: { id: parsed.data.userId }, select: { id: true } });
    if (!user) return { success: false, message: "ব্যবহারকারী পাওয়া যায়নি।" };
    const hashed = await hashPassword(parsed.data.password);
    await prisma.$transaction(async (tx) => {
      const account = await tx.account.findFirst({ where: { userId: user.id, providerId: "credential" }, select: { id: true } });
      if (account) await tx.account.update({ where: { id: account.id }, data: { password: hashed } });
      else await tx.account.create({ data: { accountId: user.id, providerId: "credential", userId: user.id, password: hashed } });
      await tx.session.deleteMany({ where: { userId: user.id } });
    });
    return { success: true, message: "নতুন পাসওয়ার্ড সেট হয়েছে। ব্যবহারকারীকে নতুন পাসওয়ার্ড দিয়ে আবার লগইন করতে হবে।" };
  } catch (error) {
    return { success: false, message: messageFromError(error) };
  }
}

export async function deleteManagedUser(userId: string): Promise<UserActionResult> {
  const session = await requireAdmin();
  const parsed = objectId.safeParse(userId);
  if (!parsed.success) return { success: false, message: "ব্যবহারকারী ID সঠিক নয়।" };
  if (parsed.data === session.user.id) return { success: false, message: "নিজের অ্যাকাউন্ট মুছে ফেলা যাবে না।" };

  try {
    const user = await prisma.user.findUnique({ where: { id: parsed.data }, select: { id: true, name: true, role: true, isActive: true } });
    if (!user) return { success: false, message: "ব্যবহারকারী পাওয়া যায়নি।" };
    if (isStaffRole(user.role) && user.isActive && (await wouldLeaveNoAdmin(user.id))) return { success: false, message: "শেষ সক্রিয় উস্তাদজিকে মুছে ফেলা যাবে না।" };

    // Run deletes sequentially outside a transaction to avoid MongoDB's 5-second
    // interactive-transaction timeout when a user has many related records.
    // Ownership of cycles/amal-items transfers to the acting Ustadhji first.
    await prisma.cycle.updateMany({ where: { createdById: user.id }, data: { createdById: session.user.id } });
    await prisma.amalItem.updateMany({ where: { createdById: user.id }, data: { createdById: session.user.id } });
    // Delete the member's own message thread and any messages they sent.
    await prisma.message.deleteMany({ where: { OR: [{ memberId: user.id }, { senderId: user.id }] } });
    const conversations = await prisma.conversation.findMany({ where: { OR: [{ userAId: user.id }, { userBId: user.id }] }, select: { id: true } });
    if (conversations.length) {
      const ids = conversations.map((item) => item.id);
      const messageIds = (await prisma.directMessage.findMany({ where: { conversationId: { in: ids } }, select: { id: true } })).map((item) => item.id);
      if (messageIds.length) await prisma.messageReaction.deleteMany({ where: { kind: "DM", messageId: { in: messageIds } } });
      await prisma.directMessage.deleteMany({ where: { conversationId: { in: ids } } });
      await prisma.conversation.deleteMany({ where: { id: { in: ids } } });
    }
    await prisma.bookReadingLog.deleteMany({ where: { userId: user.id } });
    await prisma.book.deleteMany({ where: { userId: user.id } });
    await prisma.ustadhReview.deleteMany({ where: { OR: [{ memberId: user.id }, { reviewerId: user.id }] } });
    await prisma.amalComment.deleteMany({ where: { OR: [{ memberId: user.id }, { authorId: user.id }] } });
    // Groups they created move to the acting Ustadhji (who becomes an admin of each) instead of vanishing with their members.
    const ownedGroups = await prisma.chatGroup.findMany({ where: { createdById: user.id }, select: { id: true } });
    for (const group of ownedGroups) {
      await prisma.chatGroup.update({ where: { id: group.id }, data: { createdById: session.user.id } });
      await prisma.groupMember.upsert({ where: { groupId_userId: { groupId: group.id, userId: session.user.id } }, create: { groupId: group.id, userId: session.user.id, isAdmin: true }, update: { isAdmin: true } });
    }
    await prisma.messageReaction.deleteMany({ where: { userId: user.id } });
    await prisma.announcement.deleteMany({ where: { authorId: user.id } });
    await prisma.quranProgress.deleteMany({ where: { userId: user.id } });
    await prisma.dailyAmalEntry.deleteMany({ where: { userId: user.id } });
    await prisma.session.deleteMany({ where: { userId: user.id } });
    await prisma.account.deleteMany({ where: { userId: user.id } });
    await prisma.user.delete({ where: { id: user.id } });

    refreshUsers();
    return { success: true, message: `${user.name}-এর অ্যাকাউন্ট মুছে ফেলা হয়েছে।` };
  } catch (error) {
    return { success: false, message: messageFromError(error) };
  }
}
