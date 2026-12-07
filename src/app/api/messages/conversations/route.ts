import { apiViewer, noStore, unauthorized } from "@/lib/api-viewer";
import { getUnreadCountFor, listConversations } from "@/lib/messages";

/** GET /api/messages/conversations → the signed-in user's own conversations (newest first) + total unread. */
export async function GET(request: Request) {
  const viewer = await apiViewer(request);
  if (!viewer) return unauthorized();
  const [conversations, unread] = await Promise.all([listConversations(viewer), getUnreadCountFor(viewer)]);
  return Response.json({ conversations, unread }, { headers: noStore });
}
