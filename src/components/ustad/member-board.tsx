"use client";

import { Gender } from "@prisma/client";
import { AlertTriangle, LayoutGrid, Lock, MessageSquarePlus, PenLine, Search } from "lucide-react";
import Link from "next/link";
import { useMemo, useState } from "react";

import { Segmented } from "@/components/ustad/sheet";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { cn } from "@/lib/utils";

export type BoardMember = {
  id: string;
  name: string;
  gender: Gender;
  hidden: boolean;
  /** Submitted today? (null when hidden) */
  todayStatus: "submitted" | "draft" | "none" | null;
  todayPercent: number | null;
  weekPercent: number | null;
  /** Bengali-formatted date of the last submission, or null. */
  lastSubmitted: string | null;
  needsAttention: boolean;
  /** Last 7 days, oldest first: percentage or null (no submission). */
  spark: (number | null)[];
  /** তাকবীরে উলা / আউয়াল ওয়াক্ত streak (null when hidden or not applicable). */
  streak: { current: number; best: number; label: string } | null;
};

type Filter = "all" | "MALE" | "FEMALE" | "attention" | "pending";

/** Tapping a name opens the choices: the khata grid (7 / 30 days), a message, a review. Never the fill-in form. */
function MemberOptions({ member, readOnly }: { member: BoardMember; readOnly: boolean }) {
  const item = "flex h-10 items-center gap-2 rounded-lg px-3 text-sm font-semibold text-foreground hover:bg-surface-sunken";
  return (
    <Popover>
      <PopoverTrigger className="block max-w-full truncate text-left text-sm font-bold text-foreground hover:text-primary">{member.name}</PopoverTrigger>
      <PopoverContent align="start" className="w-56 p-1.5">
        <Link href={`/dashboard/amalnama/grid?member=${member.id}&days=7`} className={item}><LayoutGrid className="size-4 text-primary" /> ৭ দিনের গ্রিড</Link>
        <Link href={`/dashboard/amalnama/grid?member=${member.id}&days=30`} className={item}><LayoutGrid className="size-4 text-primary" /> ৩০ দিনের গ্রিড</Link>
        {readOnly ? null : (
          <>
            <Link href={`/dashboard/ustad/messages?member=${member.id}`} className={item}><MessageSquarePlus className="size-4 text-primary" /> বার্তা পাঠান</Link>
            <Link href={`/dashboard/ustad/reviews?member=${member.id}`} className={item}><PenLine className="size-4 text-primary" /> রিভিউ লিখুন</Link>
          </>
        )}
      </PopoverContent>
    </Popover>
  );
}

export function MemberBoard({ members, readOnly = false }: { members: BoardMember[]; readOnly?: boolean }) {
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState<Filter>("all");

  const filtered = useMemo(() => {
    const needle = query.trim().toLowerCase();
    return members.filter((member) => {
      if (needle && !member.name.toLowerCase().includes(needle)) return false;
      if (filter === "MALE" || filter === "FEMALE") return member.gender === filter;
      if (filter === "attention") return member.needsAttention;
      if (filter === "pending") return !member.hidden && member.todayStatus !== "submitted";
      return true;
    });
  }, [members, query, filter]);

  const count = (predicate: (member: BoardMember) => boolean) => members.filter(predicate).length;

  return (
    <div className="space-y-3">
      <div className="surface space-y-3 rounded-card p-3 sm:p-4">
        <div className="relative">
          <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-subtle-foreground" />
          <Input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="সদস্যের নাম খুঁজুন" className="pl-9" aria-label="সদস্য খুঁজুন" />
        </div>
        <Segmented<Filter>
          value={filter}
          onChange={setFilter}
          options={[
            { value: "all", label: "সবাই", count: members.length },
            { value: "pending", label: "আজ বাকি", count: count((m) => !m.hidden && m.todayStatus !== "submitted") },
            { value: "attention", label: "মনোযোগ দরকার", count: count((m) => m.needsAttention) },
            { value: "MALE", label: "ভাইয়েরা", count: count((m) => m.gender === Gender.MALE) },
            { value: "FEMALE", label: "বোনেরা", count: count((m) => m.gender === Gender.FEMALE) },
          ]}
        />
      </div>

      {filtered.length === 0 ? (
        <p className="surface rounded-card p-8 text-center text-sm text-muted-foreground">এই তালিকায় কোনো সদস্য নেই।</p>
      ) : (
        <ul className="surface divide-y divide-hairline overflow-hidden rounded-card">
          {filtered.map((member) => {
            const done = member.spark.filter((value) => value !== null).length;
            return (
              <li key={member.id} className="flex items-center gap-2.5 px-3 py-2.5">
                <span className={cn("grid size-8 shrink-0 place-items-center rounded-full text-sm font-bold", member.gender === Gender.FEMALE ? "bg-female-soft text-female" : "bg-primary-soft text-primary")}>
                  {member.name.trim().slice(0, 1)}
                </span>
                <div className="min-w-0 flex-1">
                  {member.hidden ? (
                    <span className="block truncate text-sm font-bold text-foreground">{member.name}</span>
                  ) : (
                    <MemberOptions member={member} readOnly={readOnly} />
                  )}
                  {member.hidden ? (
                    <p className="mt-0.5 flex items-center gap-1 text-[11px] text-muted-foreground">
                      <Lock className="size-3" /> আমলনামা গোপন
                    </p>
                  ) : (
                    <div className="mt-1 flex items-center gap-2">
                      <span className="flex items-center gap-1" aria-label="গত ৭ দিন">
                        {member.spark.map((value, index) => (
                          <span
                            key={index}
                            title={value === null ? "জমা নেই" : `${value}%`}
                            className={cn("size-3 rounded-full", value === null ? "border-[1.5px] border-danger" : value >= 75 ? "bg-success" : value >= 40 ? "bg-warning" : "bg-danger")}
                          />
                        ))}
                      </span>
                      <span className="text-[11px] font-semibold tabular-nums text-muted-foreground">{done.toLocaleString("bn-BD")}/{(7).toLocaleString("bn-BD")}</span>
                      {member.streak && member.streak.current > 0 ? <span className="text-[11px] font-bold text-gold-foreground">🔥 {member.streak.current.toLocaleString("bn-BD")}</span> : null}
                    </div>
                  )}
                </div>
                {member.hidden ? null : (
                  <div className="flex shrink-0 flex-col items-end gap-1">
                    {member.todayStatus === "submitted" ? (
                      <Badge variant="soft">জমা {member.todayPercent?.toLocaleString("bn-BD")}%</Badge>
                    ) : member.todayStatus === "draft" ? (
                      <Badge variant="warning">খসড়া</Badge>
                    ) : (
                      <Badge variant="secondary">বাকি</Badge>
                    )}
                    {member.needsAttention ? <AlertTriangle className="size-3.5 text-warning" aria-label="মনোযোগ দরকার" /> : null}
                  </div>
                )}
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
