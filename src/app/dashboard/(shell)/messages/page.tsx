import type { Metadata } from "next";

import { ConversationList } from "@/components/chat/conversation-list";
import { Badge } from "@/components/ui/badge";
import { listConversations } from "@/lib/messages";
import { requireUser } from "@/lib/permissions";

export const metadata: Metadata = { title: "বার্তা" };

/** Your own private conversations (two people each). */
export default async function MessagesPage() {
  const session = await requireUser();
  const conversations = await listConversations({ id: session.user.id, role: session.user.role, amalAdmin: session.user.amalAdmin });
  const unread = conversations.reduce((sum, item) => sum + item.unread, 0);

  return (
    <div className="mx-auto w-full min-w-0 max-w-3xl space-y-4">
      <div className="flex items-center justify-between gap-3">
        <h1 className="text-xl font-bold lg:text-2xl">বার্তা</h1>
        {unread ? <Badge>{unread.toLocaleString("bn-BD")}টি নতুন</Badge> : <Badge variant="secondary">সব পড়া হয়েছে</Badge>}
      </div>
      <ConversationList conversations={conversations} />
    </div>
  );
}
