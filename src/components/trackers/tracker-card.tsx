"use client";
import Link from "next/link";
import { motion } from "motion/react";
import { Flame, Pin } from "lucide-react";
import { IconChip } from "@/components/ui/icon";
import { Sparkline } from "@/components/charts/sparkline";
import { Ring } from "@/components/charts/ring";
import { formatValue, relativeTime } from "@/lib/format";
import { KINDS, aggregationFor } from "@/lib/kinds";
import type { TrackerDTO } from "@/lib/types";
import { QuickAction } from "./quick-action";

export function headlineFor(t: TrackerDTO): { label: string; value: number | null } {
  const s = t.summary;
  if (s === undefined) return { label: "Today", value: null };
  const agg = aggregationFor(t.kind, t.config);
  if (agg === "last") return { label: "Latest", value: s.count === 0 ? null : s.total };
  if (t.goal !== null) return { label: t.goal.period === "day" ? "Today" : t.goal.period === "week" ? "This week" : "This month", value: s[t.goal.period === "day" ? "today" : t.goal.period] };
  if (t.kind === "fuel") return { label: "This month", value: s.month };
  return { label: "Today", value: s.today };
}

export function TrackerCard({ tracker, groupName, index = 0 }: { tracker: TrackerDTO; groupName?: string; index?: number }) {
  const { label, value } = headlineFor(tracker);
  const s = tracker.summary;
  const valueText = tracker.kind === "occurrence" || tracker.kind === "event" ? `${value ?? 0}×` : formatValue(value ?? 0, tracker.kind, tracker.config, { compact: true });
  return (
    <motion.div
      layout
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.45, delay: Math.min(index, 12) * 0.035, ease: [0.22, 1, 0.36, 1] }}
    >
      <Link
        href={`/trackers/${tracker.id}`}
        className="group surface relative flex h-full flex-col overflow-hidden rounded-3xl p-4 transition-all duration-300 hover:-translate-y-0.5 hover:bg-card-hover hover:shadow-pop sm:p-5"
      >
        <div
          className="pointer-events-none absolute -right-12 -top-12 size-40 rounded-full opacity-0 blur-3xl transition-opacity duration-500 group-hover:opacity-30"
          style={{ background: tracker.color }}
        />
        <div className="flex items-start gap-3">
          <IconChip icon={tracker.icon} color={tracker.color} />
          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-1.5">
              <h3 className="truncate font-semibold tracking-tight">{tracker.name}</h3>
              {tracker.pinned ? <Pin className="size-3 shrink-0 text-fg-subtle" aria-label="Pinned" /> : null}
            </div>
            <p className="truncate text-xs text-fg-subtle">
              {groupName ?? KINDS[tracker.kind].label}
              {s !== undefined ? ` · ${relativeTime(s.lastEntryAt)}` : ""}
            </p>
          </div>
          {tracker.goal !== null && s?.goalProgress !== null && s?.goalProgress !== undefined ? (
            <Ring progress={s.goalProgress} color={tracker.goal.direction === "atMost" && s.goalProgress > 1 ? "var(--danger)" : tracker.color} size={40} stroke={4}>
              <span className="text-[10px] font-semibold tabular">{Math.round(s.goalProgress * 100)}%</span>
            </Ring>
          ) : null}
        </div>

        <div className="mt-4 flex items-end justify-between gap-3">
          <div className="min-w-0">
            <div className="text-[11px] font-medium uppercase tracking-wider text-fg-subtle">{label}</div>
            <div className="truncate text-2xl font-semibold tracking-tight tabular">{valueText}</div>
          </div>
          <QuickAction tracker={tracker} />
        </div>

        <div className="-mx-4 -mb-4 mt-3 sm:-mx-5 sm:-mb-5">
          <Sparkline data={s?.sparkline ?? []} color={tracker.color} height={44} className="w-full" />
        </div>
        {s !== undefined && s.streak > 1 ? (
          <div className="absolute bottom-3 left-4 flex items-center gap-1 rounded-full bg-bg-elevated/80 px-2 py-0.5 text-[10px] font-semibold text-warning backdrop-blur sm:left-5">
            <Flame className="size-3" /> {s.streak} day streak
          </div>
        ) : null}
      </Link>
    </motion.div>
  );
}
