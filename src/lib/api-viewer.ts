import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

/** The signed-in, still-active user of an API request (fresh role from the database), or null. */
export async function apiViewer(request: Request) {
  const session = await auth.api.getSession({ headers: request.headers });
  if (!session?.user) return null;
  const fresh = await prisma.user.findUnique({ where: { id: session.user.id }, select: { id: true, name: true, role: true, amalAdmin: true, isActive: true } });
  return fresh?.isActive ? fresh : null;
}

export const noStore = { "Cache-Control": "no-store" } as const;
export const unauthorized = () => Response.json({ error: "unauthorized" }, { status: 401, headers: noStore });
