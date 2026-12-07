"use client";

import { useEffect, useState, type ReactNode } from "react";

/**
 * Tajweed colouring (same data and colours as the Android app). The rule list below has the same order as the app's
 * TajweedRule; public/data/tajweed/NNN.json holds, per surah and per script, [start, end, rule] triples (UTF-16 positions in
 * the text the reader shows) — see scripts/export-tajweed-web.mjs.
 *
 * Colours are CSS variables (--tj-N, defined in globals.css for light and dark) so a dark reader theme gets the lighter tones.
 */
export const TAJWEED_RULES: { label: string; hint: string; light: string; dark: string }[] = [
  { label: "হামযাতুল ওয়াসল", hint: "মিলিয়ে পড়লে উচ্চারিত হয় না", light: "#9E9E9E", dark: "#8A8F94" },
  { label: "লাম শামসিয়্যাহ", hint: "লাম পড়া হয় না, পরের অক্ষরে তাশদীদ", light: "#9E9E9E", dark: "#8A8F94" },
  { label: "নীরব অক্ষর", hint: "লেখা থাকে, উচ্চারিত হয় না", light: "#9E9E9E", dark: "#8A8F94" },
  { label: "মাদ্দে তাবয়ী", hint: "স্বাভাবিক মাদ্দ — ২ হরকত", light: "#537FFF", dark: "#8FB0FF" },
  { label: "মাদ্দে জায়েয / আরিদ", hint: "২, ৪ বা ৬ হরকত", light: "#4050FF", dark: "#8C96FF" },
  { label: "মাদ্দে লাযিম", hint: "অবশ্যই ৬ হরকত", light: "#000EBC", dark: "#6E78FF" },
  { label: "মাদ্দে ওয়াজিব মুত্তাসিল", hint: "৪ বা ৫ হরকত", light: "#2144C1", dark: "#7C95F0" },
  { label: "কলকলা", hint: "সাকিন ق ط ب ج د — প্রতিধ্বনির মতো", light: "#DD0008", dark: "#FF6B6E" },
  { label: "গুন্নাহ", hint: "নূন ও মীমে তাশদীদ — নাকে ২ হরকত", light: "#FF7E1E", dark: "#FFA35C" },
  { label: "ইখফা", hint: "নূন সাকিন/তানবীন লুকিয়ে, গুন্নাহসহ", light: "#9400A8", dark: "#D76BEA" },
  { label: "ইখফায়ে শাফাওয়ী", hint: "মীম সাকিনের পরে ب", light: "#D500B7", dark: "#FF6BE6" },
  { label: "ইকলাব", hint: "নূন সাকিন/তানবীন ب-এর আগে م হয়ে যায়", light: "#26BFFD", dark: "#6BD4FF" },
  { label: "ইদগাম (গুন্নাহসহ)", hint: "ي ن م و — মিলিয়ে, নাকে", light: "#169777", dark: "#43C9A6" },
  { label: "ইদগাম (গুন্নাহ ছাড়া)", hint: "ل ر — মিলিয়ে, গুন্নাহ ছাড়া", light: "#169200", dark: "#5BCB45" },
  { label: "ইদগামে শাফাওয়ী", hint: "মীম সাকিনের পরে م", light: "#58B800", dark: "#8EDC45" },
  { label: "ইদগামে মুতাজানিসাইন", hint: "একই মাখরাজের অক্ষর মিলে যায়", light: "#A1A1A1", dark: "#9AA0A6" },
  { label: "ইদগামে মুতাকারিবাইন", hint: "কাছাকাছি মাখরাজের অক্ষর মিলে যায়", light: "#A1A1A1", dark: "#9AA0A6" },
];

type SurahTajweed = { u: number[][]; i: number[][] };
const cache = new Map<number, SurahTajweed | null>();
const pending = new Map<number, Promise<void>>();

function load(surah: number): Promise<void> {
  if (cache.has(surah)) return Promise.resolve();
  let job = pending.get(surah);
  if (!job) {
    job = fetch(`/data/tajweed/${String(surah).padStart(3, "0")}.json`)
      .then((response) => (response.ok ? (response.json() as Promise<SurahTajweed>) : null))
      .catch(() => null)
      .then((data) => {
        cache.set(surah, data);
        pending.delete(surah);
      });
    pending.set(surah, job);
  }
  return job;
}

/** Spans of one ayah, once its surah's file is loaded (null while loading, off, or when the file is missing). */
export type TajweedLookup = (surah: number, ayah: number) => number[] | null;

/** Loads the tajweed files of the given surahs (only while `enabled`) and returns a lookup for the reader's script. */
export function useTajweed(surahs: number[], enabled: boolean, script: "indopak" | "uthmani"): TajweedLookup {
  const [, setVersion] = useState(0);
  const key = surahs.join(",");
  useEffect(() => {
    if (!enabled) return;
    let alive = true;
    Promise.all(key.split(",").filter(Boolean).map((value) => load(Number(value)))).then(() => {
      if (alive) setVersion((value) => value + 1);
    });
    return () => {
      alive = false;
    };
  }, [key, enabled]);
  return (surah, ayah) => {
    if (!enabled) return null;
    const data = cache.get(surah);
    return data?.[script === "indopak" ? "i" : "u"]?.[ayah - 1] ?? null;
  };
}

/** The ayah's Arabic text with the rule colours applied (plain text when there are no spans). */
export function TajweedText({ text, spans }: { text: string; spans: number[] | null }): ReactNode {
  if (!spans || spans.length < 3) return text;
  const parts: ReactNode[] = [];
  let position = 0;
  for (let i = 0; i + 2 < spans.length; i += 3) {
    const start = spans[i];
    const end = spans[i + 1];
    const rule = spans[i + 2];
    if (start < position || end > text.length || start >= end || !TAJWEED_RULES[rule]) continue;
    if (start > position) parts.push(text.slice(position, start));
    parts.push(
      <span key={i} style={{ color: `var(--tj-${rule})` }}>
        {text.slice(start, end)}
      </span>,
    );
    position = end;
  }
  if (position < text.length) parts.push(text.slice(position));
  return <>{parts}</>;
}

/** Colour legend (name + short Bangla hint), merged for rules that share a colour. */
export function TajweedLegend({ className }: { className?: string }) {
  return (
    <ul className={className ?? "grid gap-x-4 gap-y-2 sm:grid-cols-2"}>
      {TAJWEED_RULES.map((rule, index) => (
        <li key={rule.label} className="flex items-start gap-2.5">
          <span aria-hidden className="mt-1.5 size-3 shrink-0 rounded-full" style={{ background: `var(--tj-${index})` }} />
          <span className="min-w-0">
            <span className="block text-[13px] font-semibold leading-5 text-foreground">{rule.label}</span>
            <span className="block text-[11px] leading-4 text-muted-foreground">{rule.hint}</span>
          </span>
        </li>
      ))}
    </ul>
  );
}
