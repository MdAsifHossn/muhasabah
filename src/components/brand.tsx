import Image from "next/image";
import Link from "next/link";

import { cn } from "@/lib/utils";

/** App mark: the Amalnama logo tile (gold book, pen and crescent on deep green, with the Bengali name). */
export function BrandMark({ className }: { className?: string }) {
  return (
    <span className={cn("grid size-10 shrink-0 place-items-center overflow-hidden rounded-xl shadow-sm ring-1 ring-black/5", className)}>
      <Image src="/images/logo-mark.png" alt="" width={256} height={256} className="size-full object-cover" priority />
    </span>
  );
}

export function Brand({ className, compact = false, href = "/", hideTaglineOnMobile = false }: { className?: string; compact?: boolean; href?: string; hideTaglineOnMobile?: boolean }) {
  return (
    <Link href={href} className={cn("inline-flex items-center gap-2.5", className)} aria-label="আমলনামা — হোম">
      <BrandMark />
      {!compact ? (
        <span className="min-w-0">
          <span className="block truncate text-[17px] font-bold leading-none text-foreground">আমলনামা</span>
          <span className={cn("mt-1 text-[10px] font-semibold tracking-[0.2em] text-muted-foreground", hideTaglineOnMobile ? "hidden sm:block" : "block")}>আমল • কুরআন • হাদীস</span>
        </span>
      ) : null}
    </Link>
  );
}
