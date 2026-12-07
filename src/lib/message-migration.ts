/**
 * One-time move of the old one-thread-per-member `Message` rows into two-person conversations.
 * Pure planning only (no database) so it can be tested; scripts/migrate-messages.ts does the reading and writing.
 *
 *  - sent by staff (sender is not the thread member) -> conversation (member, sender)
 *  - sent by the member -> conversation (member, the staff user who last wrote in that thread before it;
 *    if nobody wrote before it, the staff user who wrote first/last in the thread; else the first active Ustadhji)
 * A message ends up visible to its two people only.
 */
export type OldMessage = {
  id: string;
  memberId: string;
  senderId: string;
  body: string;
  replyToId: string | null;
  editedAt: Date | null;
  deletedAt: Date | null;
  createdAt: Date;
  readByMember: boolean;
  readByStaff: boolean;
};

export type PlannedMessage = { id: string; senderId: string; body: string; replyToId: string | null; editedAt: Date | null; deletedAt: Date | null; createdAt: Date };
export type PlannedConversation = { userAId: string; userBId: string; messages: PlannedMessage[]; aLastReadAt: Date | null; bLastReadAt: Date | null; lastMessageAt: Date };
export type MigrationPlan = {
  conversations: PlannedConversation[];
  /** Messages that could not be placed (no counterpart exists): nothing is lost, they stay in the old collection. */
  skipped: { id: string; reason: string }[];
  totalMessages: number;
};

const pair = (x: string, y: string): [string, string] => (x < y ? [x, y] : [y, x]);
const later = (current: Date | null, candidate: Date) => (!current || candidate > current ? candidate : current);

export function planMigration(old: OldMessage[], fallbackStaffId: string | null): MigrationPlan {
  const threads = new Map<string, OldMessage[]>();
  for (const message of old) threads.set(message.memberId, [...(threads.get(message.memberId) ?? []), message]);

  const byPair = new Map<string, PlannedConversation>();
  const keyOfMessage = new Map<string, string>();
  const skipped: MigrationPlan["skipped"] = [];
  let placed = 0;

  for (const [memberId, list] of threads) {
    list.sort((a, b) => a.createdAt.getTime() - b.createdAt.getTime());
    const firstStaff = list.find((message) => message.senderId !== memberId)?.senderId ?? null;
    let lastStaff: string | null = null;
    for (const message of list) {
      const fromStaff = message.senderId !== memberId;
      if (fromStaff) lastStaff = message.senderId;
      const staffId = fromStaff ? message.senderId : (lastStaff ?? firstStaff ?? fallbackStaffId);
      if (!staffId || staffId === memberId) {
        skipped.push({ id: message.id, reason: "no staff counterpart" });
        continue;
      }
      const [userAId, userBId] = pair(memberId, staffId);
      const key = `${userAId}:${userBId}`;
      const conversation = byPair.get(key) ?? { userAId, userBId, messages: [], aLastReadAt: null, bLastReadAt: null, lastMessageAt: message.createdAt };
      conversation.messages.push({ id: message.id, senderId: message.senderId, body: message.body, replyToId: message.replyToId, editedAt: message.editedAt, deletedAt: message.deletedAt, createdAt: message.createdAt });
      conversation.lastMessageAt = later(conversation.lastMessageAt, message.createdAt);
      // Old read flags -> "read up to" times: the receiver had read the newest read message sent to them.
      const receiverRead = fromStaff ? message.readByMember : message.readByStaff;
      if (receiverRead) {
        const receiverIsA = message.senderId === userBId;
        if (receiverIsA) conversation.aLastReadAt = later(conversation.aLastReadAt, message.createdAt);
        else conversation.bLastReadAt = later(conversation.bLastReadAt, message.createdAt);
      }
      byPair.set(key, conversation);
      keyOfMessage.set(message.id, key);
      placed += 1;
    }
  }

  // A quoted message must live in the same conversation; otherwise only the quote is dropped (the message stays).
  for (const [key, conversation] of byPair) {
    for (const message of conversation.messages) {
      if (message.replyToId && keyOfMessage.get(message.replyToId) !== key) message.replyToId = null;
    }
  }

  return { conversations: [...byPair.values()], skipped, totalMessages: placed };
}
