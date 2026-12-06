import { WifiOff } from "lucide-react";
import type { Metadata } from "next";

import { PageHeader } from "@/components/design/page-header";
import { AppDownloadLink } from "@/components/layout/app-download-link";

export const metadata: Metadata = { title: "নেট ছাড়া কুরআন" };

/** The offline Quran lives in the Android app now (a website cannot keep it without a service worker). */
export default function OfflineQuranPage() {
  return (
    <div className="mx-auto max-w-2xl space-y-5">
      <PageHeader eyebrow="কুরআন" title="নেট ছাড়া কুরআন" description="ইন্টারনেট ছাড়া কুরআন পড়া ও শোনা।" />
      <div className="surface flex flex-col items-center gap-3 rounded-card p-8 text-center">
        <span className="grid size-14 place-items-center rounded-2xl bg-primary-soft text-primary">
          <WifiOff className="size-7" />
        </span>
        <p className="text-base font-semibold text-foreground">নেট ছাড়া কুরআন পড়তে ও শুনতে মুহাসাবাহ অ্যাপ ব্যবহার করুন।</p>
        <AppDownloadLink className="mt-1" />
      </div>
    </div>
  );
}
