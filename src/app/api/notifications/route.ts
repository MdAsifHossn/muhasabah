import { auth } from "@/lib/auth";
import { getUnreadCountFor } from "@/lib/messages";
import { prisma } from "@/lib/prisma";

const objectId = /^[a-f\d]{24}$/i;

async function currentUserId(request: Request) {
  const session = await auth.api.getSession({ headers: request.headers });
  if (!session?.user) return null;
  // Re-check the account: the signed session cookie can outlive a deactivation.
  const user = await prisma.user.findUnique({ where: { id: session.user.id }, select: { isActive: true } });
  return user?.isActive ? session.user.id : null;
}

/** GET /api/notifications → the latest 20 + the unread count of the signed-in user. */
export async function GET(request: Request) {
  const userId = await currentUserId(request);
  if (!userId) return Response.json({ error: "unauthorized" }, { status: 401 });
  const viewerRow = await prisma.user.findUnique({ where: { id: userId }, select: { id: true, role: true, amalAdmin: true } });
  const unreadFilter = { userId, OR: [{ readAt: null }, { readAt: { isSet: false } }] };
  const [items, unread, notificationsUnread, messagesUnread] = await Promise.all([
    prisma.notification.findMany({ where: { userId }, orderBy: { createdAt: "desc" }, take: 20, select: { id: true, kind: true, title: true, body: true, href: true, readAt: true, createdAt: true } }),
    prisma.notification.count({ where: unreadFilter }),
    // Bell number without private-message entries (those have their own icon / count).
    prisma.notification.count({ where: { ...unreadFilter, kind: { not: "MESSAGE" } } }),
    viewerRow ? getUnreadCountFor(viewerRow) : Promise.resolve(0),
  ]);
  return Response.json({ items, unread, notificationsUnread, messagesUnread }, { headers: { "Cache-Control": "no-store" } });
}

/** POST { id } marks one read, POST { all: true } marks everything read. Only ever touches the caller's own rows. */
export async function POST(request: Request) {
  const userId = await currentUserId(request);
  if (!userId) return Response.json({ error: "unauthorized" }, { status: 401 });
  const body = (await request.json().catch(() => null)) as { id?: unknown; all?: unknown } | null;
  const now = new Date();
  if (body?.all === true) {
    await prisma.notification.updateMany({ where: { userId, OR: [{ readAt: null }, { readAt: { isSet: false } }] }, data: { readAt: now } });
  } else if (typeof body?.id === "string" && objectId.test(body.id)) {
    await prisma.notification.updateMany({ where: { id: body.id, userId, OR: [{ readAt: null }, { readAt: { isSet: false } }] }, data: { readAt: now } });
  } else {
    return Response.json({ error: "bad request" }, { status: 400 });
  }
  return Response.json({ ok: true });
}

/** The three counters every client needs after a change. */
async function counters(userId: string) {
  const viewerRow = await prisma.user.findUnique({ where: { id: userId }, select: { id: true, role: true, amalAdmin: true } });
  const unreadFilter = { userId, OR: [{ readAt: null }, { readAt: { isSet: false } }] };
  const [unread, notificationsUnread, messagesUnread] = await Promise.all([
    prisma.notification.count({ where: unreadFilter }),
    prisma.notification.count({ where: { ...unreadFilter, kind: { not: "MESSAGE" } } }),
    viewerRow ? getUnreadCountFor(viewerRow) : Promise.resolve(0),
  ]);
  return { unread, notificationsUnread, messagesUnread };
}

/**
 * DELETE { id } removes one of the caller's own notifications, DELETE { all: true } all of them.
 * Always scoped to the signed-in user — another user's notification can never be deleted.
 * A browser request that names a different Origin than this site is refused (cross-site delete).
 */
export async function DELETE(request: Request) {
  const userId = await currentUserId(request);
  if (!userId) return Response.json({ error: "unauthorized" }, { status: 401 });
  const origin = request.headers.get("origin");
  const host = request.headers.get("x-forwarded-host") ?? request.headers.get("host");
  if (origin && host) {
    let originHost = "";
    try {
      originHost = new URL(origin).host;
    } catch {
      /* malformed Origin → refused below */
    }
    if (originHost !== host) return Response.json({ error: "forbidden" }, { status: 403 });
  }
  const body = (await request.json().catch(() => null)) as { id?: unknown; all?: unknown } | null;
  if (body?.all === true) {
    await prisma.notification.deleteMany({ where: { userId } });
  } else if (typeof body?.id === "string" && objectId.test(body.id)) {
    await prisma.notification.deleteMany({ where: { id: body.id, userId } });
  } else {
    return Response.json({ error: "bad request" }, { status: 400 });
  }
  return Response.json({ ok: true, ...(await counters(userId)) });
}
