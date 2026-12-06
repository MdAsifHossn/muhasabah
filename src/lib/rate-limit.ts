import { prisma } from "@/lib/prisma";

/**
 * Fixed-window limiter backed by the database (works across serverless instances).
 * Returns how many seconds to wait when the limit is hit, otherwise null (and counts this attempt).
 */
export async function hitRateLimit(key: string, max: number, windowSeconds: number): Promise<number | null> {
  const now = new Date();
  try {
    const row = await prisma.rateLimit.findUnique({ where: { key } });
    if (!row || now.getTime() - row.windowStart.getTime() >= windowSeconds * 1000) {
      await prisma.rateLimit.upsert({ where: { key }, create: { key, count: 1, windowStart: now }, update: { count: 1, windowStart: now } });
      return null;
    }
    if (row.count >= max) return Math.max(1, Math.ceil((row.windowStart.getTime() + windowSeconds * 1000 - now.getTime()) / 1000));
    await prisma.rateLimit.update({ where: { key }, data: { count: { increment: 1 } } });
    return null;
  } catch {
    // The limiter must never lock everybody out because of a database hiccup.
    return null;
  }
}

/** "১২ মিনিট" style wait text. */
export function waitText(seconds: number) {
  const minutes = Math.max(1, Math.ceil(seconds / 60));
  return `${minutes.toLocaleString("bn-BD")} মিনিট`;
}
