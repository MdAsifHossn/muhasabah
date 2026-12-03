import { Palette } from "lucide-react";

import { CardSection } from "@/components/design/card-section";
import { PageHeader } from "@/components/design/page-header";
import { AppearanceEditor } from "@/components/theme/appearance-editor";
import { requireAdmin } from "@/lib/permissions";
import { getSiteSettings } from "@/lib/site-settings";

export const metadata = { title: "সাইটের চেহারা" };

/** Ustad panel only: the site-wide default theme + background (what everyone sees unless they chose their own). */
export default async function AdminAppearancePage() {
  await requireAdmin();
  const settings = await getSiteSettings();
  return (
    <div className="mx-auto max-w-4xl space-y-5">
      <PageHeader eyebrow="উস্তাদ প্যানেল" title="সাইটের চেহারা" description="সবার জন্য ডিফল্ট থিম ও ব্যাকগ্রাউন্ড। যারা নিজের ডিভাইসে আলাদা থিম বেছে নিয়েছেন, তাদের চেহারা বদলাবে না।" />
      <CardSection title={<span className="flex items-center gap-2"><Palette className="size-[18px] text-primary" /> গ্লোবাল থিম ও ব্যাকগ্রাউন্ড</span>} description="৪২টি থিম ও ৫টি ব্যাকগ্রাউন্ড। প্রকাশ করলে যারা নিজে বাছেননি, তারা সবাই এটাই দেখবে।">
        <AppearanceEditor savedTheme={settings.theme} savedBackground={settings.background} />
      </CardSection>
    </div>
  );
}
