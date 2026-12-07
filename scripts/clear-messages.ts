/**
 * One-time clean start: delete the site's chat messages. Old messages are NOT migrated.
 *
 *   npx tsx scripts/clear-messages.ts                 # DRY RUN (default): only counts, deletes NOTHING
 *   npx tsx scripts/clear-messages.ts --apply         # deletes (a) old Message, (b) Conversation + DirectMessage,
 *                                                     #   (c) MessageReaction "DM", (d) Notification kind MESSAGE
 *   npx tsx scripts/clear-messages.ts --apply --groups  # additionally deletes group messages + "GROUP" reactions
 *
 * Groups and their members are never touched, only their messages (and only with --groups).
 * Needs DATABASE_URL (read from .env). After deleting it counts again and shows the numbers should be zero.
 */
import { PrismaClient } from "@prisma/client";

try {
  process.loadEnvFile(".env");
} catch {
  /* no .env file: DATABASE_URL must already be set */
}

const apply = process.argv.includes("--apply");
const groups = process.argv.includes("--groups");
const prisma = new PrismaClient();

async function count() {
  const [oldMessages, directMessages, conversations, dmReactions, messageNotifications, groupMessages, groupReactions] = await Promise.all([
    prisma.message.count(),
    prisma.directMessage.count(),
    prisma.conversation.count(),
    prisma.messageReaction.count({ where: { kind: "DM" } }),
    prisma.notification.count({ where: { kind: "MESSAGE" } }),
    prisma.groupMessage.count(),
    prisma.messageReaction.count({ where: { kind: "GROUP" } }),
  ]);
  return { oldMessages, directMessages, conversations, dmReactions, messageNotifications, groupMessages, groupReactions };
}

function show(title: string, c: Awaited<ReturnType<typeof count>>) {
  console.log(`\n== ${title} ==`);
  console.log(`ক) পুরোনো Message                 : ${c.oldMessages}`);
  console.log(`খ) DirectMessage                  : ${c.directMessages}`);
  console.log(`   Conversation                   : ${c.conversations}`);
  console.log(`গ) MessageReaction (DM)           : ${c.dmReactions}`);
  console.log(`ঘ) Notification (MESSAGE)         : ${c.messageNotifications}`);
  console.log(`ঙ) GroupMessage                   : ${c.groupMessages}${groups ? "" : "   (--groups ছাড়া মুছবে না)"}`);
  console.log(`   MessageReaction (GROUP)        : ${c.groupReactions}${groups ? "" : "   (--groups ছাড়া মুছবে না)"}`);
}

async function main() {
  if (!process.env.DATABASE_URL) throw new Error("DATABASE_URL is not set.");
  show(apply ? "APPLY — আগের সংখ্যা" : "DRY RUN — কিছু মোছা হয়নি, শুধু গোনা", await count());
  if (!apply) {
    console.log("\nমুছতে চাইলে --apply দিয়ে আবার চালান (গ্রুপের বার্তাসহ মুছতে --apply --groups)।");
    return;
  }

  await prisma.messageReaction.deleteMany({ where: { kind: "DM" } });
  await prisma.directMessage.deleteMany({});
  await prisma.conversation.deleteMany({});
  await prisma.message.deleteMany({});
  await prisma.notification.deleteMany({ where: { kind: "MESSAGE" } });
  if (groups) {
    await prisma.messageReaction.deleteMany({ where: { kind: "GROUP" } });
    await prisma.groupMessage.deleteMany({});
  }
  show("মোছার পরে (শূন্য হওয়ার কথা)", await count());
}

main()
  .catch((error) => {
    console.error(error);
    process.exitCode = 1;
  })
  .finally(() => prisma.$disconnect());
