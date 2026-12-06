"use client";

import { CalendarRange, Printer } from "lucide-react";
import { useRouter } from "next/navigation";

/** "মাস অনুযায়ী": any of the last 12 months of a member's khata. */
export function GridMonthPicker({ months, active, memberId }: { months: { key: string; label: string }[]; active: string | null; memberId?: string }) {
  const router = useRouter();
  return (
    <label className={`surface inline-flex h-10 items-center gap-2 rounded-lg border px-3 text-sm font-semibold ${active ? "border-active" : "border-hairline-strong"}`}>
      <CalendarRange className="size-4 shrink-0 text-primary" aria-hidden />
      <span className="sr-only">মাস অনুযায়ী</span>
      <select
        value={active ?? ""}
        onChange={(event) => {
          const value = event.target.value;
          if (value) router.push(`/dashboard/amalnama/grid?month=${value}${memberId ? `&member=${memberId}` : ""}`);
        }}
        className="h-9 cursor-pointer bg-transparent text-sm font-semibold text-foreground outline-none"
      >
        <option value="">মাস অনুযায়ী…</option>
        {months.map((month) => (
          <option key={month.key} value={month.key}>
            {month.label}
          </option>
        ))}
      </select>
    </label>
  );
}

/** Prints / saves the khata as one A4 landscape page (the print stylesheet hides everything else). */
export function PrintGridButton() {
  return (
    <button type="button" onClick={() => {
        try {
          if (typeof window.print === "function") window.print();
        } catch {
          /* printing unavailable in this browser */
        }
      }} className="inline-flex h-10 shrink-0 items-center gap-2 rounded-lg border border-hairline-strong bg-surface px-4 text-sm font-semibold text-muted-foreground transition-colors hover:border-primary hover:text-primary">
      <Printer className="size-4" /> প্রিন্ট / PDF
    </button>
  );
}
