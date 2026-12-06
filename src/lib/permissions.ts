import { Role } from "@prisma/client";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { cache } from "react";

import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

/**
 * Two active roles:
 * - MEMBER: নিজের আমলনামা, কুরআন, হাদীস, বই ও প্রোফাইল।
 * - USTADH: সদস্যের সব সুবিধার সঙ্গে পুরো সিস্টেমের একমাত্র administrator
 *   — সদস্য, রোল, পাসওয়ার্ড, সাইকেল, আমল, নোটিশ ও রিভিউ নিয়ন্ত্রণ করেন।
 *
 * ADMIN is kept only as a legacy database value so existing deployments can
 * be migrated safely. It is never granted access or offered in the UI.
 */
/** One session lookup per request, shared by the layout and the page. */
const getSession = cache(async () => {
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session?.user) return null;
  // The signed session cookie is cached for minutes — re-read role / isActive so a
  // deactivation or demotion applies immediately.
  const fresh = await prisma.user.findUnique({ where: { id: session.user.id }, select: { role: true, isActive: true, hideAmalnama: true, amalAdmin: true } });
  if (!fresh) return null;
  return { ...session, user: { ...session.user, role: fresh.role, isActive: fresh.isActive, hideAmalnama: fresh.hideAmalnama, amalAdmin: fresh.amalAdmin === true } };
});

export async function requireUser() {
  const session = await getSession();
  if (!session?.user || !session.user.isActive) redirect("/login");
  return session;
}

export async function requireRole(allowedRoles: readonly Role[]) {
  const session = await requireUser();
  if (!allowedRoles.includes(session.user.role as Role)) redirect("/dashboard");
  return session;
}

export function requireAdmin() {
  return requireRole([Role.USTADH]);
}

export function requireUstadhOrAdmin() {
  return requireRole([Role.USTADH]);
}

export function isStaffRole(role: unknown): boolean {
  return role === Role.USTADH;
}

export function isAdminRole(role: unknown): boolean {
  // Kept as a compatibility helper for existing callers. Ustadhji is the
  // only administrator now.
  return role === Role.USTADH;
}

/**
 * আমল-অ্যাডমিন: a MEMBER whom Ustadhji switched on (`User.amalAdmin`). They keep
 * filling their own Amalnama, and may also see every member's Amalnama (never a
 * hidden one), write reviews / comments and get a notification on each
 * submission — but none of Ustadhji's system powers.
 */
export function isAmalAdmin(user: { role?: unknown; amalAdmin?: boolean | null }): boolean {
  return user.role === Role.MEMBER && user.amalAdmin === true;
}

/** Ustadhji or an আমল-অ্যাডমিন: may read members' Amalnama and give feedback. */
export function canReview(user: { role?: unknown; amalAdmin?: boolean | null }): boolean {
  return isStaffRole(user.role) || isAmalAdmin(user);
}

/**
 * Message threads: Ustadhji handles every member's thread; an আমল-অ্যাডমিন may read and
 * write in every OTHER member's thread (their own stays their own, with Ustadhji).
 */
export function canStaffThread(viewer: { id: string; role?: unknown; amalAdmin?: boolean | null }, memberId: string): boolean {
  return isStaffRole(viewer.role) || (isAmalAdmin(viewer) && viewer.id !== memberId);
}

export async function requireReviewer() {
  const session = await requireUser();
  if (!canReview(session.user)) redirect("/dashboard");
  return session;
}
