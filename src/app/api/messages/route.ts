import { apiViewer, noStore, unauthorized } from "@/lib/api-viewer";
import { findConversation, getConversationMessages, getUnreadCountFor, legacyStaffPeerId, markConversationRead, objectIdPattern } from "@/lib/messages";
import { isMessageStaff } from "@/lib/permissions";

/**
 * LEGACY (app 2.3 and older pages): GET /api/messages?member=<id>.
 * Now served from the two-person conversations: staff name the other person, an ordinary member always gets the
 * conversation with the first active Ustadhji. New clients use /api/messages/with/<userId>.
 */
export async function GET(request: Request) {
  const viewer = await apiViewer(request);
  if (!viewer) return unauthorized();
  const requested = new URL(request.url).searchParams.get("member");
  const peerId = isMessageStaff(viewer) && requested && objectIdPattern.test(requested) && requested !== viewer.id ? requested : await legacyStaffPeerId();
  if (!peerId || peerId === viewer.id) return Response.json({ messages: [], unread: await getUnreadCountFor(viewer) }, { headers: noStore });
  const conversation = await findConversation(viewer.id, peerId);
  if (conversation) await markConversationRead(conversation, viewer.id);
  const [messages, unread] = await Promise.all([conversation ? getConversationMessages(conversation, viewer) : Promise.resolve([]), getUnreadCountFor(viewer)]);
  return Response.json({ messages, unread }, { headers: noStore });
}
