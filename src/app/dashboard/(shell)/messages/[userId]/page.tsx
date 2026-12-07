import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";

import { ChatThread } from "@/components/chat/chat-thread";
import { ConversationList } from "@/components/chat/conversation-list";
import { findConversation, getConversationMessages, listConversations, markConversationRead, objectIdPattern } from "@/lib/messages";
import { canMessage, MESSAGE_NOT_ALLOWED, requireUser, roleLabel } from "@/lib/permissions";
import { prisma } from "@/lib/prisma";

export const metadata: Metadata = { title: "কথোপকথন" };

/** A two-person conversation: you and <userId>. Nobody else can ever see it. */
export default async function ConversationPage({ params }: { params: Promise<{ userId: string }> }) {
  const { userId } = await params;
  const session = await requireUser();
  if (!objectIdPattern.test(userId)) notFound();
  if (userId === session.user.id) redirect("/dashboard/messages");
  const viewer = { id: session.user.id, role: session.user.role, amalAdmin: session.user.amalAdmin };
  const person = await prisma.user.findUnique({ where: { id: userId }, select: { id: true, name: true, role: true, amalAdmin: true, isActive: true, gender: true } });
  if (!person) notFound();

  const canSend = canMessage(viewer, person);
  const conversation = await findConversation(viewer.id, person.id);
  // A member may only open a conversation that exists or one they are allowed to start (nobody else's, ever).
  if (!conversation && !canSend) notFound();
  if (conversation) await markConversationRead(conversation, viewer.id);
  const [messages, conversations] = await Promise.all([conversation ? getConversationMessages(conversation, viewer) : Promise.resolve([]), listConversations(viewer)]);

  return (
    <div className="mx-auto w-full min-w-0 max-w-6xl lg:[--chat-h:calc(100dvh-64px-5rem-3.5rem)]">
      <div className="grid min-w-0 gap-4 lg:grid-cols-[300px_minmax(0,1fr)] lg:items-stretch">
        <div className="hidden min-w-0 lg:block">
          <div className="no-scrollbar lg:max-h-[var(--chat-h)] lg:overflow-y-auto lg:rounded-card">
            <ConversationList conversations={conversations} selectedUserId={person.id} />
          </div>
        </div>
        <ChatThread
          key={person.id}
          memberId={person.id}
          initialMessages={messages}
          title={person.name}
          subtitle={roleLabel(person)}
          backHref="/dashboard/messages"
          isStaffView
          canPost={canSend && person.isActive}
          disabledReason={person.isActive ? MESSAGE_NOT_ALLOWED : "এই অ্যাকাউন্ট নিষ্ক্রিয় — বার্তা পাঠানো যাবে না।"}
        />
      </div>
    </div>
  );
}
