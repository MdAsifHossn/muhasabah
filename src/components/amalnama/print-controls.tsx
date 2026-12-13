"use client";

import { CalendarRange, Printer } from "lucide-react";
import { useRouter } from "next/navigation";

import { cn } from "@/lib/utils";

type Props = { memberId?: string; days: 7 | 14 | 30; mode: "until" | "blank"; start: string | null; fridayStart: string };

const chip = (active: boolean) =>
  cn("inline-flex h-10 shrink-0 items-center rounded-lg border px-3.5 text-sm font-semibold transition-colors", active ? "border-active bg-active text-on-active" : "border-hairline-strong bg-surface text-muted-foreground hover:text-foreground");

/** Options bar of the print page (never printed): length, start day, filled sheet or empty form, and the print button. */
export function PrintControls({ memberId, days, mode, start, fridayStart }: Props) {
  const router = useRouter();

  function go(next: Partial<{ days: number; mode: "until" | "blank"; start: string | null }>) {
    const params = new URLSearchParams();
    if (memberId) params.set("member", memberId);
    params.set("days", String(next.days ?? days));
    params.set("mode", next.mode ?? mode);
    const nextStart = next.start === undefined ? start : next.start;
    if (nextStart) params.set("start", nextStart);
    router.replace(`/dashboard/amalnama/print?${params.toString()}`);
  }

  return (
    <div className="no-print surface space-y-4 rounded-card p-4">
      <div>
        <p className="mb-2 text-xs font-semibold text-muted-foreground">কত দিনের খাতা</p>
        <div className="flex flex-wrap gap-2" role="group" aria-label="দিনের সংখ্যা">
          {([7, 14, 30] as const).map((value) => (
            <button key={value} type="button" onClick={() => go({ days: value })} className={chip(days === value)} aria-pressed={days === value}>
              {value.toLocaleString("bn-BD")} দিন
            </button>
          ))}
          <button type="button" onClick={() => go({ days: 7, start: fridayStart })} className={cn(chip(days === 7 && start === fridayStart), "gap-1.5")} title="এই সপ্তাহের শুক্রবার থেকে বৃহস্পতিবার">
            <CalendarRange className="size-4" /> শুক্রবার থেকে
          </button>
        </div>
      </div>

      <div>
        <p className="mb-2 text-xs font-semibold text-muted-foreground">ধরন</p>
        <div className="flex flex-wrap gap-2" role="group" aria-label="খাতার ধরন">
          <button type="button" onClick={() => go({ mode: "until", start: null })} className={chip(mode === "until")} aria-pressed={mode === "until"}>
            আমল সহ (যেগুলো জমা আছে)
          </button>
          <button type="button" onClick={() => go({ mode: "blank", start: null })} className={chip(mode === "blank")} aria-pressed={mode === "blank"}>
            খালি ছক
          </button>
        </div>
      </div>

      <div className="flex flex-wrap items-end gap-3">
        <label className="grid gap-1.5 text-xs font-semibold text-muted-foreground">
          শুরুর দিন
          <input
            type="date"
            value={start ?? ""}
            onChange={(event) => go({ start: event.target.value || null })}
            className="h-10 rounded-lg border border-hairline-strong bg-surface px-3 text-sm font-semibold text-foreground"
          />
        </label>
        {start ? (
          <button type="button" onClick={() => go({ start: null })} className="h-10 text-sm font-semibold text-primary">
            তারিখ মুছুন
          </button>
        ) : null}
        <button
          type="button"
          onClick={() => {
            try {
              if (typeof window.print === "function") window.print();
            } catch {
              /* printing unavailable in this browser */
            }
          }}
          className="ml-auto inline-flex h-10 items-center gap-2 rounded-lg bg-active px-5 text-sm font-semibold text-on-active transition hover:brightness-110"
        >
          <Printer className="size-4" /> প্রিন্ট / PDF
        </button>
      </div>
      <p className="text-xs leading-5 text-muted-foreground">শুরুর দিন না বাছলে আজকে শেষ হওয়া {days.toLocaleString("bn-BD")} দিন আসে। বাছা দিন থেকে পুরো {days.toLocaleString("bn-BD")} দিনের ঘর থাকে — যে দিনের আমলনামা নেই বা আসেনি, সেটি ফাঁকা থাকে। প্রিন্ট ডায়ালগে “Save as PDF” বেছে নিলে PDF হবে। কাগজ: A4 খাড়া (portrait)।</p>
    </div>
  );
}
