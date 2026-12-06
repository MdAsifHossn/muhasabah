"use client";

import type { Role } from "@prisma/client";
import {
  AlarmClock,
  BarChart3,
  BookMarked,
  BookOpen,
  BookOpenCheck,
  CalendarDays,
  Globe,
  Inbox,
  MessagesSquare,
  Palette,
  CalendarRange,
  ClipboardCheck,
  Home,
  LayoutGrid,
  Library,
  ListChecks,
  Megaphone,
  Menu,
  MessageCircleHeart,
  ScrollText,
  Settings,
  ShieldCheck,
  Sparkles,
  Trophy,
  Users,
  UsersRound,
  WifiOff,
  type LucideIcon,
} from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";

import { SignOutButton } from "@/components/auth/sign-out-button";
import { ThemeToggle } from "@/components/theme/theme-toggle";
import { ResponsiveSheet } from "@/components/ui/responsive-sheet";
import { cn } from "@/lib/utils";

type NavItem = { label: string; href: string; icon: LucideIcon; roles?: Role[] };
/** `amalAdminOnly`: shown only to a MEMBER whom Ustadhji made an আমল-অ্যাডমিন. */
type NavGroup = { title?: string; items: NavItem[]; roles?: Role[]; amalAdminOnly?: boolean };

export const NAV_GROUPS: NavGroup[] = [
  {
    items: [
      // The public landing page — otherwise a signed-in member (esp. on a phone) had no way back to it.
      { label: "মূল পাতা", href: "/", icon: Globe },
      { label: "হোম", href: "/dashboard", icon: Home },
      { label: "আজকের আমল", href: "/dashboard/amalnama", icon: ClipboardCheck },
      { label: "আমলের খাতা (দিনভিত্তিক)", href: "/dashboard/amalnama/grid", icon: LayoutGrid },
      { label: "সবার আমলনামা", href: "/dashboard/members", icon: UsersRound },
      { label: "আগের দিনের আমল", href: "/dashboard/amalnama/history", icon: CalendarRange },
      { label: "আমার উন্নতি", href: "/dashboard/progress", icon: BarChart3 },
      { label: "নামাজের সময়", href: "/dashboard/prayer", icon: AlarmClock },
    ],
  },
  {
    title: "পড়াশোনা",
    items: [
      { label: "আল-কুরআন", href: "/quran", icon: BookOpenCheck },
      { label: "হাদীস", href: "/dashboard/hadith", icon: BookMarked },
      { label: "আল্লাহর ৯৯ নাম", href: "/names-of-allah", icon: Sparkles },
      { label: "নামাজের দু'আ ও অর্থ", href: "/prayer/duas", icon: ScrollText },
      { label: "দোয়া ও যিকির", href: "/dua", icon: BookOpen },
      { label: "মাহরাম তালিকা", href: "/mahram", icon: UsersRound },
      { label: "কিতাবখানা (বই পড়ুন)", href: "/library", icon: Library },
      { label: "আমার বই পড়ার হিসাব", href: "/dashboard/books", icon: BookOpen },
      { label: "নেট ছাড়া কুরআন", href: "/dashboard/offline", icon: WifiOff },
      { label: "হিজরি ক্যালেন্ডার", href: "/calendar", icon: CalendarDays },
    ],
  },
  {
    title: "যোগাযোগ",
    items: [{ label: "গ্রুপ চ্যাট", href: "/dashboard/groups", icon: Users }],
  },
  {
    title: "অ্যাকাউন্ট",
    items: [{ label: "সেটিংস ও থিম", href: "/dashboard/settings", icon: Palette }],
  },
  {
    title: "উস্তাদজি",
    items: [
      { label: "উস্তাদজিকে বার্তা", href: "/dashboard/messages", icon: MessagesSquare, roles: ["MEMBER"] },
      { label: "নোটিশ", href: "/dashboard/notices", icon: Megaphone, roles: ["MEMBER"] },
      { label: "উস্তাদজির মতামত", href: "/dashboard/reviews", icon: MessageCircleHeart, roles: ["MEMBER"] },
      { label: "সবার অবস্থান (লিডারবোর্ড)", href: "/dashboard/leaderboard", icon: Trophy, roles: ["MEMBER"] },
    ],
  },
  {
    // আমল-অ্যাডমিন: only the read + feedback pages of the Ustadh panel.
    title: "অ্যাডমিন প্যানেল",
    roles: ["MEMBER"],
    amalAdminOnly: true,
    items: [
      { label: "সদস্যদের আজকের অবস্থা", href: "/dashboard/ustad", icon: UsersRound },
      { label: "সদস্যদের বার্তা", href: "/dashboard/ustad/messages", icon: Inbox },
      { label: "মতামত লিখুন", href: "/dashboard/ustad/reviews", icon: MessageCircleHeart },
    ],
  },
  {
    title: "উস্তাদ প্যানেল",
    roles: ["USTADH"],
    items: [
      { label: "সারসংক্ষেপ", href: "/dashboard/admin", icon: ShieldCheck },
      { label: "সদস্যদের আজকের অবস্থা", href: "/dashboard/ustad", icon: UsersRound },
      { label: "লিডারবোর্ড (সবার অবস্থান)", href: "/dashboard/leaderboard", icon: Trophy },
      { label: "সদস্যদের বার্তা", href: "/dashboard/ustad/messages", icon: Inbox },
      { label: "মতামত লিখুন", href: "/dashboard/ustad/reviews", icon: MessageCircleHeart },
      { label: "নোটিশ দিন", href: "/dashboard/ustad/notices", icon: Megaphone },
      { label: "আমলের তালিকা", href: "/dashboard/amal-items", icon: ListChecks },
      { label: "ব্যবহারকারী ব্যবস্থাপনা", href: "/dashboard/admin/members", icon: Users },
      { label: "সাইটের চেহারা (গ্লোবাল)", href: "/dashboard/admin/appearance", icon: Palette },
      { label: "সিস্টেম সেটিংস", href: "/dashboard/admin/settings", icon: Settings },
    ],
  },
];

const BOTTOM_ITEMS: NavItem[] = [
  { label: "হোম", href: "/dashboard", icon: Home },
  { label: "আমলনামা", href: "/dashboard/amalnama", icon: ClipboardCheck },
  { label: "কুরআন", href: "/quran", icon: BookOpenCheck },
  { label: "হাদীস", href: "/dashboard/hadith", icon: BookMarked },
];

const ALL_HREFS = [...new Set(NAV_GROUPS.flatMap((group) => group.items.map((item) => item.href)))];

/** Longest matching href wins, so nested routes never light up two items. */
function isActive(pathname: string, href: string) {
  const matches = ALL_HREFS.filter((h) => (h === "/dashboard" ? pathname === h : pathname === h || pathname.startsWith(`${h}/`)));
  if (!matches.includes(href)) return false;
  return matches.reduce((longest, h) => (h.length > longest.length ? h : longest), matches[0]) === href;
}

function visibleGroups(role: Role, amalAdmin: boolean) {
  return NAV_GROUPS.map((group) => ({ ...group, items: group.items.filter((item) => !item.roles || item.roles.includes(role)) }))
    .filter((group) => (!group.roles || group.roles.includes(role)) && (!group.amalAdminOnly || amalAdmin) && group.items.length > 0);
}

function NavList({ role, amalAdmin = false, onNavigate }: { role: Role; amalAdmin?: boolean; onNavigate?: () => void }) {
  const pathname = usePathname();
  return (
    <nav aria-label="মূল নেভিগেশন" className="space-y-5">
      {visibleGroups(role, amalAdmin).map((group, index) => (
        <div key={group.title ?? index}>
          {group.title ? (
            <p className="mb-1.5 px-3 text-[11px] font-bold tracking-wider text-subtle-foreground">{group.title}</p>
          ) : null}
          <div className="space-y-0.5">
            {group.items.filter((item) => !item.roles || item.roles.includes(role)).map((item) => {
              const active = isActive(pathname, item.href);
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  onClick={onNavigate}
                  aria-current={active ? "page" : undefined}
                  className={cn(
                    "flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition-colors",
                    active
                      ? "bg-primary-soft font-semibold text-primary-soft-foreground"
                      : "text-muted-foreground hover:bg-surface-sunken hover:text-foreground",
                  )}
                >
                  <item.icon className={cn("size-[18px] shrink-0", active && "text-primary")} />
                  <span className="truncate">{item.label}</span>
                </Link>
              );
            })}
          </div>
        </div>
      ))}
    </nav>
  );
}

/** Desktop sidebar body. */
export function DashboardNav({ role, amalAdmin = false }: { role: Role; amalAdmin?: boolean }) {
  return <NavList role={role} amalAdmin={amalAdmin} />;
}

/**
 * Phone navigation: four primary tabs + "আরও" which opens a full-height
 * sheet with every section the role can reach (and sign-out / theme).
 */
export function MobileBottomNav({ role, amalAdmin = false, name, roleLabel }: { role: Role; amalAdmin?: boolean; name: string; roleLabel: string }) {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);

  const moreActive = !BOTTOM_ITEMS.some((item) => isActive(pathname, item.href));

  return (
    <>
      <nav
        aria-label="নিচের নেভিগেশন"
        className="fixed inset-x-0 bottom-0 z-40 border-t border-hairline bg-surface/95 pb-[env(safe-area-inset-bottom)] backdrop-blur-xl lg:hidden"
      >
        <ul className="mx-auto grid max-w-lg grid-cols-5">
          {BOTTOM_ITEMS.map((item) => {
            const active = isActive(pathname, item.href);
            return (
              <li key={item.href}>
                <Link
                  href={item.href}
                  aria-current={active ? "page" : undefined}
                  className={cn(
                    "flex min-h-[60px] flex-col items-center justify-center gap-1 py-1 text-[11px] font-semibold transition-colors",
                    active ? "text-primary" : "text-subtle-foreground",
                  )}
                >
                  <span className={cn("grid h-7 w-12 place-items-center rounded-full transition-colors", active && "bg-primary-soft")}>
                    <item.icon className={cn("size-5", active && "stroke-[2.3]")} />
                  </span>
                  <span className="max-w-full truncate px-1 text-center whitespace-nowrap leading-none">{item.label}</span>
                </Link>
              </li>
            );
          })}
          <li>
            <button
              type="button"
              onClick={() => setOpen(true)}
              aria-expanded={open}
              className={cn(
                "flex min-h-[60px] w-full flex-col items-center justify-center gap-1 py-1 text-[11px] font-semibold transition-colors",
                moreActive ? "text-primary" : "text-subtle-foreground",
              )}
            >
              <span className={cn("grid h-7 w-12 place-items-center rounded-full", moreActive && "bg-primary-soft")}>
                <Menu className="size-5" />
              </span>
              <span className="max-w-full truncate px-1 text-center whitespace-nowrap leading-none">আরও</span>
            </button>
          </li>
        </ul>
      </nav>

      <ResponsiveSheet open={open} onClose={() => setOpen(false)} title={name} description={roleLabel} className="lg:hidden">
        <div className="mb-4 flex items-center justify-between rounded-xl bg-muted px-3 py-2">
          <span className="text-sm font-medium text-muted-foreground">থিম</span>
          <ThemeToggle />
        </div>
        <NavList role={role} amalAdmin={amalAdmin} onNavigate={() => setOpen(false)} />
        <div className="mt-4 border-t pt-3">
          <SignOutButton />
        </div>
      </ResponsiveSheet>
    </>
  );
}
