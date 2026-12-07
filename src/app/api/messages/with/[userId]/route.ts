import { apiViewer, noStore, unauthorized } from "@/lib/api-viewer";
import { findConversation, getConversationMessages, getUnreadCountFor, markConversationRead, objectIdPattern } from "@/lib/messages";
import { canMessage, MESSAGE_NOT_ALLOWED, roleLabel } from "@/lib/permissions";
import { prisma } from "@/lib/prisma";

/**
 * GET /api/messages/with/<userId> → the two-person conversation between the signed-in user and <userId>.
 * Marks it read for the caller. There is no way to read anyone else's conversation: the id is only ever "the other person".
 */
export async function GET(request: Request, context: { params: Promise<{ userId: string }> }) {
  const viewer = await apiViewer(request);
  if (!viewer) return unauthorized();
  const { userId } = await context.params;
  if (!objectIdPattern.test(userId) || userId === viewer.id) return Response.json({ error: "bad request" }, { status: 400, headers: noStore });
  const person = await prisma.user.findUnique({ where: { id: userId }, select: { id: true, name: true, role: true, amalAdmin: true, isActive: true, gender: true } });
  if (!person) return Response.json({ error: "not found" }, { status: 404, headers: noStore });
  const conversation = await findConversation(viewer.id, userId);
  if (conversation) await markConversationRead(conversation, viewer.id);
  const [messages, unread] = await Promise.all([conversation ? getConversationMessages(conversation, viewer) : Promise.resolve([]), getUnreadCountFor(viewer)]);
  const canSend = canMessage(viewer, person);
  return Response.json(
    { with: { id: person.id, name: person.name, roleLabel: roleLabel(person), gender: person.gender, isActive: person.isActive }, messages, unread, canSend, disabledReason: canSend ? null : person.isActive ? MESSAGE_NOT_ALLOWED : "এই অ্যাকাউন্ট নিষ্ক্রিয়।" },
    { headers: noStore },
  );
}
