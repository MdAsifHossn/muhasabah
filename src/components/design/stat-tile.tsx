import type { LucideIcon } from "lucide-react";

import { cn } from "@/lib/utils";

export interface StatTileProps {
  label: string;
  value: string | number;
  note?: string;
  icon?: LucideIcon;
  /** Optional 0–100 progress bar under the number. */
  progress?: number;
  tone?: "primary" | "gold" | "info" | "danger" | "female" | "success";
  className?: string;
}

const toneClass = {
  primary: "bg-primary/15 text-primary ring-primary/25",
  gold: "bg-gold/18 text-gold ring-gold/30",
  info: "bg-info/15 text-info ring-info/25",
  danger: "bg-danger/15 text-danger ring-danger/25",
  female: "bg-female/15 text-female ring-female/25",
  success: "bg-success/15 text-success ring-success/25",
};

/** A soft wash of the tone's colour in the corner of the tile. */
const washClass = {
  primary: "from-primary/12",
  gold: "from-gold/16",
  info: "from-info/12",
  danger: "from-danger/12",
  female: "from-female/12",
  success: "from-success/12",
};

const barClass = {
  primary: "bg-primary",
  gold: "bg-gold",
  info: "bg-info",
  danger: "bg-danger",
  female: "bg-female",
  success: "bg-success",
};

/** A single number with its meaning. Two fit side by side on a phone. */
export function StatTile({ label, value, note, icon: Icon, progress, tone = "primary", className }: StatTileProps) {
  return (
    <div className={cn("surface rounded-card bg-linear-to-br via-card to-card p-4 sm:p-5", washClass[tone], className)}>
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="truncate text-xs font-medium text-muted-foreground sm:text-sm">{label}</p>
          <p className="mt-1 text-xl font-bold tabular-nums leading-7 text-foreground sm:text-2xl">{value}</p>
          {note ? <p className="mt-0.5 text-[11px] leading-4 text-subtle-foreground sm:text-xs">{note}</p> : null}
        </div>
        {Icon ? (
          <span className={cn("grid size-9 shrink-0 place-items-center rounded-xl ring-1 sm:size-10", toneClass[tone])}>
            <Icon className="size-5" aria-hidden />
          </span>
        ) : null}
      </div>
      {typeof progress === "number" ? (
        <div className="mt-3 h-1.5 overflow-hidden rounded-full bg-surface-sunken">
          <div
            className={cn("h-full rounded-full transition-[width] duration-500 ease-soft", barClass[tone])}
            style={{ width: `${Math.max(0, Math.min(100, progress))}%` }}
          />
        </div>
      ) : null}
    </div>
  );
}
