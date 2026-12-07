"use client";

import { ArrowLeft, Loader2, MessageSquarePlus, Search } from "lucide-react";
import Link from "next/link";
import { useEffect, useMemo, useState } from "react";

import { inboxStamp } from "@/components/chat/format";
import { Badge } from "@/components/ui/badge";
import type { Contact, ConversationItem } from "@/lib/messages";
import { cn } from "@/lib/utils";

const toBn = (value: number) => value.toLocaleString("bn-BD");

const avatarTone = (gender: string) => (gender === "FEMALE" ? "bg-female-soft text-female" : "bg-primary-soft text-primary");

/**
 * The signed-in user's own conversations (name, role, last message, unread) plus "নতুন বার্তা":
 * a searchable list of ONLY the people they may message (the server decides that list).
 */
export function ConversationList({ conversations, selectedUserId }: { conversations: ConversationItem[]; selectedUserId?: string }) {
  const [query, setQuery] = useState("");
  const [composing, setComposing] = useState(false);
  const [contacts, setContacts] = useState<Contact[] | null>(null);
  const q = query.trim().toLowerCase();

  const filtered = useMemo(() => (q ? conversations.filter((item) => item.name.toLowerCase().includes(q)) : conversations), [conversations, q]);

  useEffect(() => {
    if (!composing) return;
    let alive = true;
    const timer = setTimeout(async () => {
      try {
        const response = await fetch(`/api/messages/contacts?q=${encodeURIComponent(query.trim())}`, { cache: "no-store" });
        const data = (await response.json()) as { contacts?: Contact[] };
        if (alive) setContacts(data.contacts ?? []);
      } catch {
        if (alive) setContacts([]);
      }
    }, 250);
    return () => {
      alive = false;
      clearTimeout(timer);
    };
  }, [composing, query]);

  return (
    <div className="min-w-0 space-y-3">
      <div className="flex items-center gap-2">
        {composing ? (
          <button type="button" onClick={() => setComposing(false)} aria-label="ফিরে যান" className="grid size-12 shrink-0 place-items-center rounded-xl border bg-card text-muted-foreground hover:text-foreground">
            <ArrowLeft className="size-5" />
          </button>
        ) : null}
        <div className="relative min-w-0 flex-1">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 size-[18px] -translate-y-1/2 text-subtle-foreground" />
          <input
            type="search"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder={composing ? "কাকে বার্তা দেবেন? নাম খুঁজুন…" : "কথোপকথন খুঁজুন…"}
            aria-label={composing ? "ব্যবহারকারী খুঁজুন" : "কথোপকথন খুঁজুন"}
            className="field-3d h-12 w-full rounded-xl pl-11 pr-4 text-base shadow-xs outline-none transition placeholder:text-subtle-foreground focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/25 md:text-sm"
          />
        </div>
        {!composing ? (
          <button type="button" onClick={() => setComposing(true)} className="flex h-12 shrink-0 items-center gap-1.5 rounded-xl bg-primary px-3.5 text-sm font-semibold text-primary-foreground shadow-xs transition hover:opacity-90">
            <MessageSquarePlus className="size-[18px]" />
            <span>নতুন বার্তা</span>
          </button>
        ) : null}
      </div>

      {composing ? (
        contacts === null ? (
          <div className="grid place-items-center rounded-card border bg-card py-10 text-muted-foreground">
            <Loader2 className="size-5 animate-spin" />
          </div>
        ) : contacts.length ? (
          <ul className="overflow-hidden rounded-xl border bg-card shadow-card">
            {contacts.map((contact) => (
              <li key={contact.userId} className="border-b last:border-b-0">
                <Link href={`/dashboard/messages/${contact.userId}`} className="flex items-center gap-3 px-3 py-3 transition hover:bg-accent/60 sm:px-4">
                  <span className={cn("grid size-10 shrink-0 place-items-center rounded-full text-sm font-bold", avatarTone(contact.gender))}>{contact.name.trim().slice(0, 1)}</span>
                  <span className="min-w-0 flex-1 truncate font-semibold">{contact.name}</span>
                  <Badge variant="secondary">{contact.roleLabel}</Badge>
                </Link>
              </li>
            ))}
          </ul>
        ) : (
          <div className="rounded-card border border-dashed bg-card px-5 py-10 text-center text-sm text-muted-foreground">কাউকে পাওয়া যায়নি।</div>
        )
      ) : filtered.length ? (
        <ul className="overflow-hidden rounded-xl border bg-card shadow-card">
          {filtered.map((item) => (
            <li key={item.userId} className="border-b last:border-b-0">
              <Link href={`/dashboard/messages/${item.userId}`} className={cn("flex items-center gap-3 px-3 py-3 transition hover:bg-accent/60 active:bg-accent sm:px-4", selectedUserId === item.userId && "bg-primary-soft")}>
                <span className={cn("grid size-10 shrink-0 place-items-center rounded-full text-sm font-bold sm:size-11", avatarTone(item.gender))}>{item.name.trim().slice(0, 1)}</span>
                <span className="min-w-0 flex-1">
                  <span className="flex items-center gap-2">
                    <span className={cn("truncate text-[15px]", item.unread ? "font-bold" : "font-semibold")}>{item.name}</span>
                    <Badge variant="secondary">{item.roleLabel}</Badge>
                    {!item.isActive ? <Badge variant="secondary">নিষ্ক্রিয়</Badge> : null}
                  </span>
                  <span className={cn("mt-0.5 block truncate text-sm", item.unread ? "font-medium text-foreground" : "text-muted-foreground")}>
                    {item.lastMine ? "আপনি: " : ""}
                    {item.lastDeleted ? <em>বার্তাটি মুছে ফেলা হয়েছে</em> : item.lastBody}
                  </span>
                </span>
                <span className="flex shrink-0 flex-col items-end gap-1.5">
                  <span className={cn("text-xs", item.unread ? "font-semibold text-primary" : "text-subtle-foreground")}>{inboxStamp(item.lastAt)}</span>
                  {item.unread ? <span className="grid min-w-6 place-items-center rounded-lg bg-primary px-1.5 text-xs font-bold leading-6 text-primary-foreground">{toBn(item.unread)}</span> : <span className="h-6" />}
                </span>
              </Link>
            </li>
          ))}
        </ul>
      ) : (
        <div className="rounded-card border border-dashed bg-card px-5 py-10 text-center text-sm text-muted-foreground">
          {q ? "এই নামে কোনো কথোপকথন নেই।" : "এখনো কোনো কথোপকথন নেই। “নতুন বার্তা” চেপে কথা শুরু করুন।"}
        </div>
      )}
    </div>
  );
}
