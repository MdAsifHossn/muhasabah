"use client";

import Link from "next/link";

import { Brand } from "@/components/brand";
import { GuestMenu } from "@/components/layout/guest-menu";
import { ShareButton } from "@/components/layout/share-button";
import { SiteNavLinks } from "@/components/layout/site-nav-links";
import { UserMenu } from "@/components/layout/user-menu";
import { ThemeToggle } from "@/components/theme/theme-toggle";
import { Button } from "@/components/ui/button";
import { authClient } from "@/lib/auth-client";

const ROLE_LABELS: Record<string, string> = { MEMBER: "সদস্য", USTADH: "উস্তাদজি", ADMIN: "পুরনো অ্যাডমিন (মাইগ্রেট করুন)" };

/**
 * Top bar for public pages (landing, calendar, reading pages). It reads the session in the browser, so the page itself
 * has no per-visitor data and can be served from the cache/CDN. Account area keeps a fixed size while it loads (no jump).
 */
export function SiteHeader() {
  const { data, isPending } = authClient.useSession();
  const user = data?.user && data.user.isActive ? data.user : null;

  return (
    <header className="sticky top-0 z-40 border-b bg-background/85 pt-[env(safe-area-inset-top)] backdrop-blur-xl">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-3 px-4 sm:px-6">
        <Brand hideTaglineOnMobile className="min-w-0" />
        <div className="flex items-center gap-1.5 sm:gap-2">
          <SiteNavLinks signedIn={Boolean(user)} />
          <ThemeToggle className="hidden sm:grid" />
          <ShareButton />
          {user ? (
            <UserMenu
              site
              name={user.name}
              email={user.email}
              roleLabel={ROLE_LABELS[user.role] ?? ""}
              isStaff={user.role === "USTADH"}
              hideAmalnama={Boolean((user as { hideAmalnama?: boolean }).hideAmalnama)}
              amalAdmin={Boolean((user as { amalAdmin?: boolean }).amalAdmin)}
            />
          ) : isPending ? (
            <span aria-hidden className="h-10 w-24" />
          ) : (
            <>
              <GuestMenu />
              <Button asChild size="sm" className="h-10 px-4">
                <Link href="/login">প্রবেশ</Link>
              </Button>
            </>
          )}
        </div>
      </div>
    </header>
  );
}
