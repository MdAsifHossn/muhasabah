/**
 * One-time migration: old per-member `Message` rows -> two-person `Conversation` / `DirectMessage`.
 *
 *   npx tsx scripts/migrate-messages.ts            # DRY RUN (default): only reads, prints the counts, writes NOTHING
 *   npx tsx scripts/migrate-messages.ts --apply    # really writes (only after the dry run looks right)
 *
 * Needs DATABASE_URL (read from .env). Safe to run twice: messages keep their old ids and existing ones are skipped.
 * The old `Message` collection is never modified or deleted - it stays as a backup.
 */
import { PrismaClient, Role } from "@prisma/client";

import { planMigration, type OldMessage } from "../src/lib/message-migration";

try {
  process.loadEnvFile(".env");
} catch {
  /* no .env file: DATABASE_URL must already be set */
}

const apply = process.argv.includes("--apply");
const prisma = new PrismaClient();

async function main() {
  if (!process.env.DATABASE_URL) throw new Error("DATABASE_URL is not set.");
  const old: OldMessage[] = await prisma.message.findMany({
    select: { id: true, memberId: true, senderId: true, body: true, replyToId: true, editedAt: true, deletedAt: true, createdAt: true, readByMember: true, readByStaff: true },
  });
  const fallback = await prisma.user.findFirst({ where: { role: Role.USTADH, isActive: true }, orderBy: { createdAt: "asc" }, select: { id: true } });
  const plan = planMigration(old, fallback?.id ?? null);

  const names = new Map((await prisma.user.findMany({ select: { id: true, name: true } })).map((user) => [user.id, user.name]));
  console.log(apply ? "== APPLY ==" : "== DRY RUN (nothing is written) ==");
  console.log(`Old messages found      : ${old.length}`);
  console.log(`Will be migrated        : ${plan.totalMessages}`);
  console.log(`Cannot be placed (kept) : ${plan.skipped.length}`);
  console.log(`Conversations           : ${plan.conversations.length}`);
  for (const conversation of plan.conversations) {
    console.log(`  ${names.get(conversation.userAId) ?? conversation.userAId}  <->  ${names.get(conversation.userBId) ?? conversation.userBId} : ${conversation.messages.length} messages`);
  }
  for (const item of plan.skipped.slice(0, 20)) console.log(`  skipped ${item.id}: ${item.reason}`);

  if (!apply) {
    console.log("\nDry run only. To write, run again with --apply.");
    return;
  }

  let created = 0;
  let already = 0;
  for (const planned of plan.conversations) {
    const conversation = await prisma.conversation.upsert({
      where: { userAId_userBId: { userAId: planned.userAId, userBId: planned.userBId } },
      create: { userAId: planned.userAId, userBId: planned.userBId, lastMessageAt: planned.lastMessageAt, aLastReadAt: planned.aLastReadAt, bLastReadAt: planned.bLastReadAt },
      update: {},
    });
    const have = new Set((await prisma.directMessage.findMany({ where: { id: { in: planned.messages.map((message) => message.id) } }, select: { id: true } })).map((row) => row.id));
    const fresh = planned.messages.filter((message) => !have.has(message.id));
    already += planned.messages.length - fresh.length;
    if (fresh.length) await prisma.directMessage.createMany({ data: fresh.map((message) => ({ ...message, conversationId: conversation.id })) });
    created += fresh.length;
  }
  console.log(`\nDone. Messages written: ${created}, already there: ${already}.`);
}

main()
  .catch((error) => {
    console.error(error);
    process.exitCode = 1;
  })
  .finally(() => prisma.$disconnect());
