"use client";
import { Check, Pause, Play, Plus } from "lucide-react";
import { motion } from "motion/react";
import { toast } from "sonner";
import { useShell } from "@/components/app/shell-context";
import { useDeleteEntry, useSaveEntry, useTimer } from "@/hooks/queries";
import { useNow } from "@/hooks/use-media";
import { formatDuration, formatNumber } from "@/lib/format";
import type { TrackerDTO } from "@/lib/types";
import { cn } from "@/lib/utils";

export function LiveElapsed({ since, className }: { since: string; className?: string }) {
  const now = useNow(1000);
  const secs = now === 0 ? 0 : (now - new Date(since).getTime()) / 1000;
  return <span className={cn("tabular", className)}>{formatDuration(secs, { clock: true })}</span>;
}

/** One-tap primary action appropriate for the tracker kind. */
export function QuickAction({ tracker, size = "md" }: { tracker: TrackerDTO; size?: "md" | "lg" }) {
  const { openEntry } = useShell();
  const timer = useTimer(tracker.id);
  const save = useSaveEntry(tracker.id);
  const del = useDeleteEntry();
  const dim = size === "lg" ? "h-12 px-5 text-base" : "h-10 px-3.5 text-sm";

  const instant = () => {
    save.mutate(
      { data: {} },
      {
        onSuccess: (entry) =>
          toast.success(`${tracker.name} logged`, {
            description: tracker.kind === "counter" ? `+${formatNumber(tracker.config.step ?? 1)}` : undefined,
            action: { label: "Undo", onClick: () => del.mutate(entry.id) },
          }),
      },
    );
  };

  const base = cn("relative inline-flex shrink-0 items-center justify-center gap-1.5 rounded-xl font-medium transition-all duration-200 active:scale-95 disabled:opacity-60 [&_svg]:size-4", dim);

  if (tracker.kind === "timer") {
    const running = tracker.runningEntry !== null;
    return (
      <button
        type="button"
        disabled={timer.isPending}
        onClick={(e) => {
          e.preventDefault();
          e.stopPropagation();
          timer.mutate(running ? "stop" : "start", { onSuccess: () => toast.success(running ? "Timer stopped" : "Timer started", { description: tracker.name }) });
        }}
        aria-label={running ? `Stop ${tracker.name}` : `Start ${tracker.name}`}
        className={cn(base, running ? "animate-pulse-ring bg-danger text-white" : "text-white")}
        style={running ? { color: "white" } : { background: tracker.color, boxShadow: `0 8px 20px -8px ${tracker.color}` }}
      >
        {running ? <Pause fill="currentColor" /> : <Play fill="currentColor" />}
        {running && tracker.runningEntry !== null ? <LiveElapsed since={tracker.runningEntry.timestamp} /> : "Start"}
      </button>
    );
  }
  if (tracker.kind === "counter" || tracker.kind === "occurrence" || tracker.kind === "event") {
    return (
      <motion.button
        type="button"
        whileTap={{ scale: 0.9 }}
        disabled={save.isPending}
        onClick={(e) => {
          e.preventDefault();
          e.stopPropagation();
          instant();
        }}
        aria-label={`Log ${tracker.name}`}
        className={cn(base, "text-white")}
        style={{ background: tracker.color, boxShadow: `0 8px 20px -8px ${tracker.color}` }}
      >
        {tracker.kind === "counter" ? (
          <>
            <Plus strokeWidth={3} />
            {formatNumber(tracker.config.step ?? 1)}
          </>
        ) : (
          <>
            <Check strokeWidth={3} /> Log
          </>
        )}
      </motion.button>
    );
  }
  return (
    <button
      type="button"
      onClick={(e) => {
        e.preventDefault();
        e.stopPropagation();
        openEntry(tracker);
      }}
      aria-label={`Add entry to ${tracker.name}`}
      className={cn(base, "text-white")}
      style={{ background: tracker.color, boxShadow: `0 8px 20px -8px ${tracker.color}` }}
    >
      <Plus strokeWidth={3} /> Add
    </button>
  );
}
