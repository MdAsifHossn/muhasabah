import { notFound, redirect } from "next/navigation";

export default async function OldThreadPage({ params }: { params: Promise<{ memberId: string }> }) {
  const { memberId } = await params;
  if (!/^[a-f\d]{24}$/i.test(memberId)) notFound();
  redirect(`/dashboard/messages/${memberId}`);
}
