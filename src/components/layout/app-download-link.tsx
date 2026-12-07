import { cn } from "@/lib/utils";

/**
 * "Download the Android app". NEXT_PUBLIC_APP_DOWNLOAD_URL overrides the address; otherwise the latest GitHub release APK is used.
 * The button is always shown.
 */
const DEFAULT_APK_URL = "https://github.com/MdAsifHossn/muhasabahapp/releases/latest/download/muhasabah.apk";

export function appDownloadUrl() {
  return process.env.NEXT_PUBLIC_APP_DOWNLOAD_URL?.trim() || DEFAULT_APK_URL;
}

/** Android robot (Material icon path) — lucide has no brand icons. */
export function AndroidIcon({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden className={cn("size-5", className)}>
      <path d="M17.6 9.48l1.84-3.18c.16-.31.04-.69-.26-.85a.637.637 0 0 0-.83.22l-1.88 3.24a11.43 11.43 0 0 0-8.94 0L5.65 5.67a.643.643 0 0 0-.87-.2c-.28.18-.37.54-.22.83L6.4 9.48A10.78 10.78 0 0 0 1 18h22a10.78 10.78 0 0 0-5.4-8.52zM7 15.25a1.25 1.25 0 1 1 0-2.5 1.25 1.25 0 0 1 0 2.5zm10 0a1.25 1.25 0 1 1 0-2.5 1.25 1.25 0 0 1 0 2.5z" />
    </svg>
  );
}

/** `hero`: big two-line button for the top of the landing page. `default`: compact pill. */
export function AppDownloadLink({ className, variant = "default" }: { className?: string; variant?: "default" | "hero" }) {
  const common = { href: appDownloadUrl(), target: "_blank", rel: "noopener noreferrer" } as const;
  if (variant === "hero")
    return (
      <a {...common} className={cn("group inline-flex min-w-0 items-center gap-3 rounded-xl border border-gold/40 bg-gold-soft px-4 py-2.5 text-left shadow-card transition hover:-translate-y-0.5 hover:border-gold/70 hover:shadow-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary", className)}>
        <span className="grid size-10 shrink-0 place-items-center rounded-lg bg-active text-on-active">
          <AndroidIcon className="size-6" />
        </span>
        <span className="min-w-0">
          <span className="block text-sm font-bold leading-tight text-foreground sm:text-base">অ্যান্ড্রয়েড অ্যাপ ডাউনলোড</span>
          <span className="mt-0.5 block text-[11px] text-muted-foreground sm:text-xs">ফ্রি • সরাসরি ইনস্টল</span>
        </span>
      </a>
    );
  return (
    <a {...common} className={cn("inline-flex h-10 items-center gap-2 rounded-xl bg-active px-4 text-sm font-semibold text-on-active transition hover:brightness-110", className)}>
      <AndroidIcon className="size-4" /> অ্যাপ ডাউনলোড করুন
    </a>
  );
}
