import { apiViewer, noStore, unauthorized } from "@/lib/api-viewer";
import { listContacts } from "@/lib/messages";

/** GET /api/messages/contacts?q= → only the people the signed-in user may start a conversation with. */
export async function GET(request: Request) {
  const viewer = await apiViewer(request);
  if (!viewer) return unauthorized();
  const q = new URL(request.url).searchParams.get("q") ?? "";
  return Response.json({ contacts: await listContacts(viewer, q) }, { headers: noStore });
}
