import { Download } from "lucide-react";
import Image from "next/image";

import { Reveal } from "@/components/fx/reveal";
import { AndroidIcon, appDownloadUrl } from "@/components/layout/app-download-link";

/** Compact "Install the Android app" strip of the landing page: short text, the download button and a small phone preview. */
export function AppInstallSection() {
  return (
    <section id="app" aria-labelledby="app-install-title" className="mx-auto max-w-6xl px-3 pt-8 sm:px-6 sm:pt-12">
      <Reveal>
        <div data-reveal className="hero-surface relative overflow-hidden rounded-2xl px-5 py-6 sm:px-8 sm:py-7">
          <div className="flex items-center gap-5 sm:gap-8 [&>*]:min-w-0">
            <div className="flex-1 text-center sm:text-left">
              <span className="inline-flex items-center gap-1.5 rounded-full border border-gold/40 bg-gold-soft px-3 py-1 text-xs font-bold text-foreground">
                <AndroidIcon className="size-4" /> অ্যান্ড্রয়েড অ্যাপ
              </span>
              <h2 id="app-install-title" className="mt-2.5 text-xl font-bold leading-tight sm:text-2xl lg:text-3xl">
                আমলনামা এখন আপনার ফোনে
              </h2>
              <p className="mt-1.5 text-sm leading-6 text-on-hero-muted">অ্যাপ ইনস্টল করে সহজে প্রতিদিনের আমল লিখুন।</p>
              <a
                href={appDownloadUrl()}
                target="_blank"
                rel="noopener noreferrer"
                className="mt-4 inline-flex h-11 w-full items-center justify-center gap-2 rounded-xl border border-gold/60 bg-gold-soft px-6 text-sm font-bold text-foreground shadow-card transition hover:-translate-y-0.5 hover:shadow-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary sm:w-auto sm:text-base"
              >
                <Download className="size-5" /> অ্যাপ ডাউনলোড করুন
              </a>
              <p className="mt-2 text-[11px] text-on-hero-muted">ফ্রি • APK ফাইল খুলে ইনস্টল করুন</p>
            </div>

            {/* Small phone preview: decorative. */}
            <div aria-hidden className="hidden w-[116px] shrink-0 sm:block lg:w-[132px]">
              <div className="rounded-[1.4rem] border-4 border-foreground/80 bg-card p-2 shadow-xl">
                <div className="mx-auto mb-2 h-1 w-8 rounded-full bg-foreground/20" />
                <div className="flex items-center gap-1.5">
                  <Image src="/images/logo-mark.png" alt="" width={28} height={28} className="size-7 rounded-lg" />
                  <p className="text-[11px] font-bold leading-tight text-foreground">আমলনামা</p>
                </div>
                <div className="mt-2 space-y-1">
                  {[true, true, false].map((done, index) => (
                    <div key={index} className="flex items-center gap-1.5 rounded-md border border-hairline bg-surface px-1.5 py-1">
                      <span className={`grid size-3 shrink-0 place-items-center rounded-full text-[7px] font-bold ${done ? "bg-active text-on-active" : "border border-hairline-strong"}`}>{done ? "✓" : ""}</span>
                      <span className="h-1.5 flex-1 rounded-full bg-foreground/15" />
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>
      </Reveal>
    </section>
  );
}
