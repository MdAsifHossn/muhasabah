import { BellRing, ChevronRight, Palette, ShieldCheck, UserRound } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";

import { CardSection } from "@/components/design/card-section";
import { PageHeader } from "@/components/design/page-header";
import { ThemePicker } from "@/components/theme/theme-picker";
import { isStaffRole, requireUser } from "@/lib/permissions";

export const metadata: Metadata = { title: "সেটিংস" };

/** Personal settings for everyone (members and Ustadhji): theme for the whole site, and shortcuts to account options. */
export default async function SettingsPage() {
  const session = await requireUser();
  const links = [
    { href: "/dashboard/profile", icon: UserRound, title: "প্রোফাইল", note: "নাম, ইমেইল, পাসওয়ার্ড ও আমলনামা প্রাইভেসি" },
    { href: "/dashboard/prayer", icon: BellRing, title: "রিমাইন্ডার ও পুশ", note: "নামাজের সময় ও নিষিদ্ধ সময়ের নোটিফিকেশন" },
    ...(isStaffRole(session.user.role) ? [{ href: "/dashboard/admin/settings", icon: ShieldCheck, title: "সিস্টেম সেটিংস", note: "সিস্টেমের নীতি ও রক্ষণাবেক্ষণ (উস্তাদজি)" }] : []),
  ];

  return (
    <div className="mx-auto max-w-4xl space-y-5">
      <PageHeader eyebrow="অ্যাকাউন্ট" title="সেটিংস" description="সাইটের থিম বেছে নিন — পুরো সাইটে তাৎক্ষণিক প্রযোজ্য হবে এবং এই ডিভাইসে মনে রাখা হবে।" />

      <CardSection title={<span className="flex items-center gap-2"><Palette className="size-[18px] text-primary" /> থিম</span>} description="মোট ৪১টি থিম: ১টি ব্ল্যাক অ্যান্ড হোয়াইট, ১৫টি ডার্ক, ১৫টি লাইট ও ১০টি বিশেষ।">
        <ThemePicker />
      </CardSection>

      <section aria-label="অন্যান্য সেটিংস" className="grid gap-3 sm:grid-cols-2">
        {links.map((item) => (
          <Link key={item.href} href={item.href} className="surface group flex items-center gap-3 rounded-card p-4 transition hover:border-primary/40 hover:shadow-md">
            <span className="grid size-11 shrink-0 place-items-center rounded-xl bg-primary-soft text-primary">
              <item.icon className="size-5" />
            </span>
            <span className="min-w-0 flex-1">
              <span className="block font-semibold">{item.title}</span>
              <span className="block text-xs text-muted-foreground">{item.note}</span>
            </span>
            <ChevronRight className="size-4 text-subtle-foreground transition group-hover:translate-x-0.5 group-hover:text-primary" />
          </Link>
        ))}
      </section>
    </div>
  );
}
