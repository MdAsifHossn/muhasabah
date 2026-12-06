import { auth } from "@/lib/auth";
import { fcmConfigured, sendToTokens } from "@/lib/fcm";
import { isStaffRole } from "@/lib/permissions";
import { prisma } from "@/lib/prisma";

/** POST → Ustadhji sends a test push to their own app devices and sees exactly what happened. */
export async function POST(request: Request) {
  const session = await auth.api.getSession({ headers: request.headers });
  if (!session?.user) return Response.json({ ok: false, reason: "লগইন করা নেই" }, { status: 401 });
  const user = await prisma.user.findUnique({ where: { id: session.user.id }, select: { role: true, isActive: true } });
  if (!user?.isActive || !isStaffRole(user.role)) return Response.json({ ok: false, reason: "শুধু উস্তাদজি টেস্ট পুশ পাঠাতে পারেন" }, { status: 403 });
  if (!(await fcmConfigured())) return Response.json({ ok: false, reason: "সার্ভারে FIREBASE_SERVICE_ACCOUNT বসানো নেই বা সঠিক নয়" });

  const rows = await prisma.fcmToken.findMany({ where: { userId: session.user.id }, select: { token: true } });
  if (!rows.length) return Response.json({ ok: false, devices: 0, reason: "এই অ্যাকাউন্টে কোনো অ্যাপ ডিভাইস নথিভুক্ত নেই। অ্যাপে লগইন করে আবার চেষ্টা করুন।" });

  const result = await sendToTokens(rows.map((row) => row.token), { title: "মুহাসাবাহ — পরীক্ষা", body: "পুশ নোটিফিকেশন ঠিকভাবে কাজ করছে।", url: "/dashboard", kind: "MESSAGE" });
  return Response.json({ ok: result.delivered > 0, devices: result.devices, delivered: result.delivered, reason: result.delivered ? undefined : "পাঠানো যায়নি (Firebase কনফিগারেশন বা ডিভাইস টোকেন দেখুন)" });
}
