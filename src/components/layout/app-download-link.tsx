import { Download } from "lucide-react";

import { cn } from "@/lib/utils";

/**
 * "Download the app" link. The address comes from NEXT_PUBLIC_APP_DOWNLOAD_URL; while it is empty nothing is shown,
 * so the spot is ready and the link can be added later without touching code.
 */
export function AppDownloadLink({ className }: { className?: string }) {
  const href = process.env.NEXT_PUBLIC_APP_DOWNLOAD_URL?.trim();
  if (!href) return null;
  return (
    <a href={href} target="_blank" rel="noopener noreferrer" className={cn("inline-flex h-10 items-center gap-2 rounded-xl bg-active px-4 text-sm font-semibold text-on-active transition hover:brightness-110", className)}>
      <Download className="size-4" /> অ্যাপ ডাউনলোড করুন
    </a>
  );
}
