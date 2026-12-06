import { z } from "zod";

import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

const tokenSchema = z.object({ token: z.string().trim().min(20).max(4096) });
const registerSchema = tokenSchema.extend({ platform: z.string().trim().min(1).max(20).default("android") });

async function currentUserId(request: Request) {
  const session = await auth.api.getSession({ headers: request.headers });
  if (!session?.user) return null;
  const user = await prisma.user.findUnique({ where: { id: session.user.id }, select: { isActive: true } });
  return user?.isActive ? session.user.id : null;
}

/** POST { token, platform } → this app device now belongs to the signed-in user (shared phones switch owner). */
export async function POST(request: Request) {
  const userId = await currentUserId(request);
  if (!userId) return Response.json({ error: "unauthorized" }, { status: 401 });
  const parsed = registerSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return Response.json({ error: "bad request" }, { status: 400 });
  const { token, platform } = parsed.data;
  try {
    await prisma.fcmToken.upsert({ where: { token }, create: { token, platform, userId }, update: { userId, platform } });
  } catch {
    return Response.json({ error: "unavailable" }, { status: 503 });
  }
  return Response.json({ ok: true });
}

/** DELETE { token } → logout: stop pushes to this device (own tokens only). */
export async function DELETE(request: Request) {
  const userId = await currentUserId(request);
  if (!userId) return Response.json({ error: "unauthorized" }, { status: 401 });
  const parsed = tokenSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return Response.json({ error: "bad request" }, { status: 400 });
  try {
    await prisma.fcmToken.deleteMany({ where: { token: parsed.data.token, userId } });
  } catch {
    return Response.json({ error: "unavailable" }, { status: 503 });
  }
  return Response.json({ ok: true });
}
