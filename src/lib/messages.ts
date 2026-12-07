import { Gender, Prisma, Role } from "@prisma/client";

import { maybePurgeOldChat } from "@/lib/chat-retention";
import { loadReactions, previewText, type ReactionSummary, type ReplyPreview } from "@/lib/chat-shared";
import { canMessage, isMessageStaff, roleLabel } from "@/lib/permissions";
import { prisma } from "@/lib/prisma";

/**
 * Private messages: strictly two people per conversation (`Conversation`), enforced on the server.
 * Only the two participants can read a conversation, get its notification or its push.
 * userAId is always the smaller id, so one pair of people has exactly one conversation.
 */

export type ChatMessage = {
  id: string;
  body: string;
  senderId: string;
  senderName: string;
  /** Kept for the shared chat UI: here simply "not mine" (the other person). */
  fromStaff: boolean;
  mine: boolean;
  createdAt: string;
  editedAt: string | null;
  deleted: boolean;
  /** The other person has read it (for ✓✓ on own messages). */
  readByOther: boolean;
  /** The message this one quotes (reply), if any. */
  replyTo: ReplyPreview | null;
  reactions: ReactionSummary[];
};

export type ChatViewer = { id: string; role: unknown; amalAdmin?: boolean | null };

const THREAD_LIMIT = 300;
const CONVERSATION_LIMIT = 200;
export const objectIdPattern = /^[a-f\d]{24}$/i;

export function pairOf(first: string, second: string): [string, string] {
  return first < second ? [first, second] : [second, first];
}

export type Conversation = { id: string; userAId: string; userBId: string; aLastReadAt: Date | null; bLastReadAt: Date | null };

export async function findConversation(first: string, second: string): Promise<Conversation | null> {
  const [userAId, userBId] = pairOf(first, second);
  return prisma.conversation.findUnique({ where: { userAId_userBId: { userAId, userBId } } });
}

/** The conversation of these two people (created on first use; safe against two sends racing). */
export async function getOrCreateConversation(first: string, second: string): Promise<Conversation> {
  const existing = await findConversation(first, second);
  if (existing) return existing;
  const [userAId, userBId] = pairOf(first, second);
  try {
    return await prisma.conversation.create({ data: { userAId, userBId } });
  } catch (error) {
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002") {
      const raced = await findConversation(first, second);
      if (raced) return raced;
    }
    throw error;
  }
}

export const otherOf = (conversation: Pick<Conversation, "userAId" | "userBId">, meId: string) => (conversation.userAId === meId ? conversation.userBId : conversation.userAId);
export const isParticipant = (conversation: Pick<Conversation, "userAId" | "userBId">, userId: string) => conversation.userAId === userId || conversation.userBId === userId;
const lastReadOf = (conversation: Conversation, userId: string) => (conversation.userAId === userId ? conversation.aLastReadAt : conversation.bLastReadAt);

/** Messages of one conversation, oldest first. Only call for a participant. */
export async function getConversationMessages(conversation: Conversation, viewer: ChatViewer): Promise<ChatMessage[]> {
  maybePurgeOldChat();
  const rows = await prisma.directMessage.findMany({
    where: { conversationId: conversation.id },
    orderBy: { createdAt: "desc" },
    take: THREAD_LIMIT,
    include: { sender: { select: { name: true } } },
  });
  rows.reverse();
  const byId = new Map(rows.map((row) => [row.id, row]));
  const missing = [...new Set(rows.map((row) => row.replyToId).filter((id): id is string => Boolean(id) && !byId.has(id as string)))];
  if (missing.length) for (const older of await prisma.directMessage.findMany({ where: { id: { in: missing }, conversationId: conversation.id }, include: { sender: { select: { name: true } } } })) byId.set(older.id, older);
  const reactions = await loadReactions("DM", rows.map((row) => row.id), viewer.id);
  const otherRead = lastReadOf(conversation, otherOf(conversation, viewer.id));
  return rows.map((row) => {
    const mine = row.senderId === viewer.id;
    const quoted = row.replyToId ? byId.get(row.replyToId) : undefined;
    return {
      id: row.id,
      body: row.deletedAt ? "" : row.body,
      senderId: row.senderId,
      senderName: row.sender.name,
      fromStaff: !mine,
      mine,
      createdAt: row.createdAt.toISOString(),
      editedAt: row.editedAt ? row.editedAt.toISOString() : null,
      deleted: Boolean(row.deletedAt),
      readByOther: mine && Boolean(otherRead && otherRead >= row.createdAt),
      replyTo: row.replyToId ? { id: row.replyToId, senderName: quoted?.sender.name ?? "", body: quoted && !quoted.deletedAt ? previewText(quoted.body) : "", deleted: !quoted || Boolean(quoted.deletedAt) } : null,
      reactions: reactions.get(row.id) ?? [],
    };
  });
}

/** Opening a conversation marks it read for the viewer (and clears its bell entry). */
export async function markConversationRead(conversation: Conversation, viewerId: string) {
  const now = new Date();
  await prisma.conversation.update({ where: { id: conversation.id }, data: conversation.userAId === viewerId ? { aLastReadAt: now } : { bLastReadAt: now } });
  try {
    await prisma.notification.updateMany({
      where: { userId: viewerId, dedupeKey: `dm:${conversation.id}:${viewerId}`, OR: [{ readAt: null }, { readAt: { isSet: false } }] },
      data: { readAt: now },
    });
  } catch {
    /* notifications are best-effort */
  }
}

async function unreadIn(conversation: Conversation, userId: string): Promise<number> {
  const read = lastReadOf(conversation, userId);
  return prisma.directMessage.count({
    where: { conversationId: conversation.id, senderId: { not: userId }, deletedAt: null, ...(read ? { createdAt: { gt: read } } : {}) },
  });
}

/** Total unread private messages for the header badge. */
export async function getUnreadCountFor(user: ChatViewer): Promise<number> {
  const conversations = await prisma.conversation.findMany({ where: { OR: [{ userAId: user.id }, { userBId: user.id }] }, orderBy: { lastMessageAt: "desc" }, take: CONVERSATION_LIMIT });
  const counts = await Promise.all(conversations.map((conversation) => unreadIn(conversation, user.id)));
  return counts.reduce((sum, count) => sum + count, 0);
}

export type ConversationItem = {
  userId: string;
  name: string;
  gender: Gender;
  role: Role;
  roleLabel: string;
  isActive: boolean;
  lastBody: string;
  lastAt: string;
  lastMine: boolean;
  lastDeleted: boolean;
  unread: number;
  /** The viewer may still write to this person (rules can change after the conversation began). */
  canReply: boolean;
};

export async function listConversations(viewer: ChatViewer & { id: string }): Promise<ConversationItem[]> {
  maybePurgeOldChat();
  const conversations = await prisma.conversation.findMany({ where: { OR: [{ userAId: viewer.id }, { userBId: viewer.id }] }, orderBy: { lastMessageAt: "desc" }, take: CONVERSATION_LIMIT });
  if (!conversations.length) return [];
  const people = await prisma.user.findMany({
    where: { id: { in: conversations.map((conversation) => otherOf(conversation, viewer.id)) } },
    select: { id: true, name: true, gender: true, role: true, amalAdmin: true, isActive: true },
  });
  const byId = new Map(people.map((person) => [person.id, person]));
  const items = await Promise.all(
    conversations.map(async (conversation): Promise<ConversationItem | null> => {
      const person = byId.get(otherOf(conversation, viewer.id));
      if (!person) return null;
      const [last, unread] = await Promise.all([
        prisma.directMessage.findFirst({ where: { conversationId: conversation.id }, orderBy: { createdAt: "desc" }, select: { body: true, senderId: true, createdAt: true, deletedAt: true } }),
        unreadIn(conversation, viewer.id),
      ]);
      if (!last) return null;
      return {
        userId: person.id,
        name: person.name,
        gender: person.gender,
        role: person.role,
        roleLabel: roleLabel(person),
        isActive: person.isActive,
        lastBody: last.deletedAt ? "" : last.body,
        lastAt: last.createdAt.toISOString(),
        lastMine: last.senderId === viewer.id,
        lastDeleted: Boolean(last.deletedAt),
        unread,
        canReply: canMessage(viewer, person),
      };
    }),
  );
  return items.filter((item): item is ConversationItem => item !== null).sort((a, b) => b.lastAt.localeCompare(a.lastAt));
}

export type Contact = { userId: string; name: string; gender: Gender; roleLabel: string };

/** People the viewer may start a conversation with (searchable by name). */
export async function listContacts(viewer: ChatViewer & { id: string }, query?: string): Promise<Contact[]> {
  const q = (query ?? "").trim().slice(0, 60);
  const staff = isMessageStaff(viewer);
  const people = await prisma.user.findMany({
    where: {
      isActive: true,
      id: { not: viewer.id },
      ...(staff ? {} : { OR: [{ role: Role.USTADH }, { role: Role.MEMBER, amalAdmin: true }] }),
      ...(q ? { name: { contains: q, mode: "insensitive" } } : {}),
    },
    orderBy: { name: "asc" },
    take: 60,
    select: { id: true, name: true, gender: true, role: true, amalAdmin: true },
  });
  return people.map((person) => ({ userId: person.id, name: person.name, gender: person.gender, roleLabel: roleLabel(person) }));
}

/** Old app (2.3): an ordinary member's single thread is the one with the first active Ustadhji. */
export async function legacyStaffPeerId(): Promise<string | null> {
  const ustadh = await prisma.user.findFirst({ where: { role: Role.USTADH, isActive: true }, orderBy: { createdAt: "asc" }, select: { id: true } });
  return ustadh?.id ?? null;
}
