import { BellRing, ChevronRight, Palette, ShieldCheck, UserRound } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";

import { CardSection } from "@/components/design/card-section";
import { PageHeader } from "@/components/design/page-header";
import { MyTheme } from "@/components/theme/my-theme";
import { AppearanceEditor } from "@/components/theme/appearance-editor";
import { isStaffRole, requireUser } from "@/lib/permissions";
import { getSiteSettings } from "@/lib/site-settings";

export const metadata: Metadata = { title: "সেটিংস" };

/** Settings for everyone; Ustadhji also controls the look of the whole site (theme + hero animation) here. */
export default async function SettingsPage() {
  const session = await requireUser();
  const staff = isStaffRole(session.user.role);
  const settings = await getSiteSettings();
  const links = [
    { href: "/dashboard/profile", icon: UserRound, title: "প্রোফাইল", note: "নাম, ইমেইল, পাসওয়ার্ড ও আমলনামা প্রাইভেসি" },
    { href: "/dashboard/prayer", icon: BellRing, title: "রিমাইন্ডার ও পুশ", note: "নামাজের সময় ও নিষিদ্ধ সময়ের নোটিফিকেশন" },
    ...(staff ? [{ href: "/dashboard/admin/settings", icon: ShieldCheck, title: "সিস্টেম সেটিংস", note: "সিস্টেমের নীতি ও রক্ষণাবেক্ষণ (উস্তাদজি)" }] : []),
  ];

  return (
    <div className="mx-auto max-w-4xl space-y-5">
      <PageHeader eyebrow="অ্যাকাউন্ট" title="সেটিংস" description={staff ? "নিজের ডিভাইসের থিম বেছে নিন; উস্তাদজি হিসেবে পুরো সাইটের ডিফল্টও ঠিক করতে পারবেন।" : "সাইটের থিম উস্তাদজি ঠিক করেন। চাইলে আপনি শুধু নিজের ডিভাইসের জন্য আলাদা থিম বেছে নিতে পারেন।"} />

      <CardSection title={<span className="flex items-center gap-2"><Palette className="size-[18px] text-primary" /> আমার থিম (শুধু এই ডিভাইসে)</span>} description="শুধু আপনি দেখবেন — অন্য কারও চেহারা বদলাবে না। না বাছলে সাইটের থিম চলবে।">
        <MyTheme siteTheme={settings.theme} />
      </CardSection>

      {staff ? (
        <CardSection title={<span className="flex items-center gap-2"><Palette className="size-[18px] text-primary" /> সাইটের ডিফল্ট চেহারা (সবার জন্য)</span>} description="প্রকাশ করলে যারা নিজে থিম বাছেননি, তারা সবাই এটাই দেখবে।">
          <AppearanceEditor savedTheme={settings.theme} savedBackground={settings.background} />
        </CardSection>
      ) : null}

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
