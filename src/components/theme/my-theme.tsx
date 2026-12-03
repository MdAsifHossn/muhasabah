"use client";

import { RotateCcw } from "lucide-react";
import { useEffect, useState } from "react";

import { getLocalTheme, setLocalTheme } from "@/components/theme/theme-provider";
import { ThemePicker } from "@/components/theme/theme-picker";
import { THEMES } from "@/lib/themes";

/** A visitor's own theme — kept on this device only; everyone else still sees the site theme Ustadhji set. */
export function MyTheme({ siteTheme }: { siteTheme: string }) {
  const [local, setLocal] = useState<string | null>(null);

  useEffect(() => {
    setLocal(getLocalTheme());
  }, []);

  const siteName = THEMES.find((item) => item.id === siteTheme)?.name ?? siteTheme;

  function choose(id: string) {
    setLocalTheme(id);
    setLocal(id);
  }

  function follow() {
    setLocalTheme(null);
    setLocal(null);
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-hairline bg-muted/50 px-4 py-3">
        <p className="min-w-0 text-sm">
          {local ? (
            <>
              <span className="text-muted-foreground">এই ডিভাইসে আপনার থিম: </span>
              <b>{THEMES.find((item) => item.id === local)?.name}</b>
            </>
          ) : (
            <>
              <span className="text-muted-foreground">সাইটের থিম অনুসরণ করছেন: </span>
              <b>{siteName}</b>
            </>
          )}
        </p>
        <button type="button" onClick={follow} disabled={!local} className="inline-flex h-9 items-center gap-1.5 rounded-xl border border-hairline px-3 text-sm font-semibold transition hover:bg-muted disabled:opacity-40">
          <RotateCcw className="size-4" /> সাইটের থিমে ফিরুন
        </button>
      </div>
      <ThemePicker value={local ?? siteTheme} onChange={choose} />
    </div>
  );
}
