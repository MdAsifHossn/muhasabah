import { redirect } from "next/navigation";

/** Old inbox address: the new conversation pages replace it. ?member=<id> opens that person's conversation. */
export default async function OldInboxPage({ searchParams }: { searchParams: Promise<{ member?: string }> }) {
  const { member } = await searchParams;
  redirect(member && /^[a-f\d]{24}$/i.test(member) ? `/dashboard/messages/${member}` : "/dashboard/messages");
}
