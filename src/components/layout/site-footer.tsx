import { ArrowRight } from "lucide-react";
import Link from "next/link";

import { Brand } from "@/components/brand";
import { AndroidIcon, appDownloadUrl } from "@/components/layout/app-download-link";

const COLUMNS: { title: string; links: { href: string; label: string }[] }[] = [
  {
    title: "কুরআন ও হাদীস",
    links: [
      { href: "/quran", label: "আল-কুরআন" },
      { href: "/dashboard/hadith", label: "হাদীস" },
      { href: "/library", label: "কিতাবখানা" },
      { href: "/names-of-allah", label: "আল্লাহর ৯৯ নাম" },
    ],
  },
  {
    title: "দোয়া ও জ্ঞান",
    links: [
      { href: "/dua", label: "দোয়া ও যিকির" },
      { href: "/prayer/duas", label: "নামাজের দু'আ" },
      { href: "/mahram", label: "মাহরাম তালিকা" },
      { href: "/calendar", label: "ক্যালেন্ডার" },
    ],
  },
  {
    title: "আমল",
    links: [
      { href: "/dashboard/amalnama", label: "আজকের আমল" },
      { href: "/dashboard/amalnama/grid", label: "আমলের খাতা" },
      { href: "/dashboard/prayer", label: "নামাজের সময়" },
      { href: "/login", label: "প্রবেশ / নিবন্ধন" },
    ],
  },
];

/** Public-page footer: brand, link columns, the Android app card and the copyright line. */
export function SiteFooter() {
  const year = new Date().getFullYear().toLocaleString("bn-BD", { useGrouping: false });
  return (
    <footer className="border-t border-hairline bg-surface-sunken/60">
      <div className="mx-auto max-w-6xl px-3 pb-[max(1.5rem,env(safe-area-inset-bottom))] pt-10 sm:px-6 sm:pt-14">
        <div className="grid gap-9 lg:grid-cols-[1.15fr_2fr] lg:gap-12">
          <div className="space-y-5">
            <div>
              <Brand />
              <p className="mt-3 max-w-sm text-sm leading-6 text-muted-foreground">
                প্রতিদিনের আমলের হিসাব, তাকবীরে উলার ধারাবাহিকতা, আল-কুরআন ও হাদীস — উস্তাদজির তত্ত্বাবধানে আত্মপর্যালোচনার সঙ্গী।
              </p>
            </div>

            <a
              href={appDownloadUrl()}
              target="_blank"
              rel="noopener noreferrer"
              className="group flex max-w-sm items-center gap-3.5 rounded-2xl border border-gold/35 bg-gold-soft p-3.5 shadow-card transition hover:-translate-y-0.5 hover:border-gold/70 hover:shadow-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
            >
              <span className="grid size-12 shrink-0 place-items-center rounded-xl bg-active text-on-active">
                <AndroidIcon className="size-7" />
              </span>
              <span className="min-w-0 flex-1">
                <span className="block text-sm font-bold text-foreground">অ্যান্ড্রয়েড অ্যাপ ডাউনলোড</span>
                <span className="mt-0.5 block text-xs text-muted-foreground">ফ্রি • সরাসরি ইনস্টল • নেট ছাড়া কুরআন ও নামাজের রিমাইন্ডার</span>
              </span>
              <ArrowRight className="size-4 shrink-0 text-muted-foreground transition group-hover:translate-x-0.5" />
            </a>
          </div>

          <nav aria-label="ফুটার লিংক" className="grid grid-cols-2 gap-x-6 gap-y-8 sm:grid-cols-3">
            {COLUMNS.map((column) => (
              <div key={column.title} className="min-w-0">
                <h2 className="text-xs font-bold tracking-wide text-foreground">{column.title}</h2>
                <ul className="mt-3 space-y-2.5">
                  {column.links.map((link) => (
                    <li key={link.href}>
                      <Link href={link.href} className="text-sm text-muted-foreground transition hover:text-primary">
                        {link.label}
                      </Link>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </nav>
        </div>

        <div className="mt-10 flex flex-col gap-2 border-t border-hairline pt-5 text-xs text-muted-foreground sm:flex-row sm:items-center sm:justify-between">
          <p>© {year} আমলনামা • সর্বস্বত্ব সংরক্ষিত</p>
          <p className="font-semibold text-primary">
            Developed by{" "}
            <a href="https://getasif.netlify.app/" target="_blank" rel="noopener noreferrer" className="underline decoration-primary/40 underline-offset-4 transition hover:text-primary-hover">
              Md. Asif Hossain
            </a>
          </p>
        </div>
      </div>
    </footer>
  );
}
