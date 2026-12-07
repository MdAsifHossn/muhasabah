"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";

import { actionError } from "@/lib/action-error";
import { previewText } from "@/lib/chat-shared";
import {
  findConversation,
  getConversationMessages,
  getOrCreateConversation,
  isParticipant,
  legacyStaffPeerId,
  markConversationRead,
  type ChatMessage,
} from "@/lib/messages";
import { notifyNewMessage } from "@/lib/notifications";
import { canMessage, isMessageStaff, MESSAGE_NOT_ALLOWED, requireUser } from "@/lib/permissions";
import { prisma } from "@/lib/prisma";

const objectId = z.string().regex(/^[a-f\d]{24}$/i);
const bodySchema = z.string().trim().min(1, "বার্তা খালি রাখা যাবে না।").max(2000, "বার্তা ২০০০ অক্ষরের বেশি হতে পারবে না।");

function parseBody(value: unknown) {
  const parsed = bodySchema.safeParse(value);
  if (!parsed.success) throw actionError(400, parsed.error.issues[0]?.message ?? "বার্তাটি সঠিক নয়।");
  return parsed.data;
}

function refresh() {
  revalidatePath("/dashboard/messages", "layout");
}

type Me = Awaited<ReturnType<typeof requireUser>>["user"];

/** The recipient, after the who-may-message-whom rule (server side — the UI is only a convenience). */
async function requireRecipient(me: Me, toUserId: string) {
  if (!objectId.safeParse(toUserId).success) throw actionError(400, "প্রাপক নির্বাচন সঠিক নয়।");
  const person = await prisma.user.findUnique({ where: { id: toUserId }, select: { id: true, name: true, role: true, amalAdmin: true, isActive: true } });
  if (!person) throw actionError(404, "ব্যবহারকারী পাওয়া যায়নি।");
  if (!canMessage({ id: me.id, role: me.role, amalAdmin: me.amalAdmin }, { ...person, isActive: true })) throw actionError(403, MESSAGE_NOT_ALLOWED);
  if (!person.isActive) throw actionError(403, "এই অ্যাকাউন্ট নিষ্ক্রিয় — বার্তা পাঠানো যাবে না।");
  return person;
}

export async function sendDirectMessage(input: { toUserId: string; body: string; replyToId?: string | null }): Promise<ChatMessage> {
  const session = await requireUser();
  const me = session.user;
  const body = parseBody(input.body);
  await requireRecipient(me, input.toUserId);
  const conversation = await getOrCreateConversation(me.id, input.toUserId);

  let replyTo: ChatMessage["replyTo"] = null;
  let replyToId: string | undefined;
  if (input.replyToId && objectId.safeParse(input.replyToId).success) {
    const quoted = await prisma.directMessage.findFirst({ where: { id: input.replyToId, conversationId: conversation.id }, include: { sender: { select: { name: true } } } });
    if (quoted) {
      replyToId = quoted.id;
      replyTo = { id: quoted.id, senderName: quoted.sender.name, body: quoted.deletedAt ? "" : previewText(quoted.body), deleted: Boolean(quoted.deletedAt) };
    }
  }

  const created = await prisma.directMessage.create({ data: { conversationId: conversation.id, senderId: me.id, body, replyToId } });
  // Sending counts as having read everything so far (the sender's own side).
  await prisma.conversation.update({
    where: { id: conversation.id },
    data: { lastMessageAt: created.createdAt, ...(conversation.userAId === me.id ? { aLastReadAt: created.createdAt } : { bLastReadAt: created.createdAt }) },
  });
  await notifyNewMessage({ conversationId: conversation.id, recipientId: input.toUserId, senderId: me.id, senderName: me.name, body });
  refresh();
  return {
    id: created.id,
    body: created.body,
    senderId: me.id,
    senderName: me.name,
    fromStaff: false,
    mine: true,
    createdAt: created.createdAt.toISOString(),
    editedAt: null,
    deleted: false,
    readByOther: false,
    replyTo,
    reactions: [],
  };
}

/**
 * Old app (2.3) and old pages: `memberId` named the member whose thread it was.
 * Ordinary member → conversation with the first active Ustadhji; staff → conversation with that member.
 */
export async function sendMessage(input: { memberId?: string | null; body: string; replyToId?: string | null }): Promise<ChatMessage> {
  const session = await requireUser();
  const me = session.user;
  let target: string | null | undefined = input.memberId;
  if (!isMessageStaff(me) || !target || target === me.id) target = await legacyStaffPeerId();
  if (!target || target === me.id) throw actionError(404, "বার্তা পাঠানোর মতো কাউকে পাওয়া যায়নি।");
  return sendDirectMessage({ toUserId: target, body: input.body, replyToId: input.replyToId });
}

async function requireOwnMessage(id: string) {
  const session = await requireUser();
  if (!objectId.safeParse(id).success) throw actionError(400, "বার্তা ID সঠিক নয়।");
  const message = await prisma.directMessage.findUnique({ where: { id }, include: { conversation: true } });
  if (!message || !isParticipant(message.conversation, session.user.id)) throw actionError(404, "বার্তাটি পাওয়া যায়নি।");
  if (message.senderId !== session.user.id) throw actionError(403, "শুধু নিজের বার্তা পরিবর্তন করা যায়।");
  if (message.deletedAt) throw actionError(400, "বার্তাটি আগেই মুছে ফেলা হয়েছে।");
  return message;
}

export async function editMessage(input: { id: string; body: string }) {
  const message = await requireOwnMessage(input.id);
  const body = parseBody(input.body);
  await prisma.directMessage.update({ where: { id: message.id }, data: { body, editedAt: new Date() } });
  refresh();
}

export async function deleteMessage(id: string) {
  const message = await requireOwnMessage(id);
  await prisma.directMessage.update({ where: { id: message.id }, data: { deletedAt: new Date(), body: "" } });
  await prisma.messageReaction.deleteMany({ where: { kind: "DM", messageId: message.id } });
  refresh();
}

/** Fetch + mark read for one conversation (the other person's id). */
export async function loadConversation(withUserId: string): Promise<ChatMessage[]> {
  const session = await requireUser();
  if (!objectId.safeParse(withUserId).success) throw actionError(400, "ব্যবহারকারী সঠিক নয়।");
  const conversation = await findConversation(session.user.id, withUserId);
  if (!conversation) return [];
  await markConversationRead(conversation, session.user.id);
  return getConversationMessages(conversation, { id: session.user.id, role: session.user.role, amalAdmin: session.user.amalAdmin });
}

/** Legacy helper kept for older callers: `memberId` is the other person (or null = Ustadhji). */
export async function loadThread(memberId?: string | null): Promise<ChatMessage[]> {
  const session = await requireUser();
  const target = isMessageStaff(session.user) && memberId && objectId.safeParse(memberId).success ? memberId : await legacyStaffPeerId();
  if (!target) return [];
  return loadConversation(target);
}
