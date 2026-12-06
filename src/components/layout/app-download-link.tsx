import { Download } from "lucide-react";

import { cn } from "@/lib/utils";

/**
 * "Download the app" link. NEXT_PUBLIC_APP_DOWNLOAD_URL overrides the address; otherwise the latest GitHub release APK is used.
 */
const DEFAULT_APK_URL = "https://github.com/MdAsifHossn/muhasabahapp/releases/latest/download/muhasabah.apk";

export function AppDownloadLink({ className }: { className?: string }) {
  const href = process.env.NEXT_PUBLIC_APP_DOWNLOAD_URL?.trim() || DEFAULT_APK_URL;
  return (
    <a href={href} target="_blank" rel="noopener noreferrer" className={cn("inline-flex h-10 items-center gap-2 rounded-xl bg-active px-4 text-sm font-semibold text-on-active transition hover:brightness-110", className)}>
      <Download className="size-4" /> অ্যাপ ডাউনলোড করুন
    </a>
  );
}
