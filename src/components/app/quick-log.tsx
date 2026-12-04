"use client";
import { Plus, Search } from "lucide-react";
import { useMemo, useState } from "react";
import { Modal } from "@/components/ui/modal";
import { IconChip } from "@/components/ui/icon";
import { useTrackers } from "@/hooks/queries";
import { KINDS } from "@/lib/kinds";
import { QuickAction } from "@/components/trackers/quick-action";
import { useShell } from "./shell-context";

export function QuickLog({ open, onOpenChange }: { open: boolean; onOpenChange: (o: boolean) => void }) {
  return (
    <Modal open={open} onOpenChange={onOpenChange} title="Quick log" description="Log to any tracker in a tap." size="md">
      {open ? <QuickLogBody close={() => onOpenChange(false)} /> : null}
    </Modal>
  );
}

function QuickLogBody({ close }: { close: () => void }) {
  const { openEntry, openTrackerForm } = useShell();
  const trackers = useTrackers();
  const [q, setQ] = useState("");
  const list = useMemo(() => {
    const all = trackers.data ?? [];
    const needle = q.trim().toLowerCase();
    return needle === "" ? all : all.filter((t) => t.name.toLowerCase().includes(needle) || KINDS[t.kind].label.toLowerCase().includes(needle));
  }, [trackers.data, q]);
  return (
    <div className="space-y-3">
      <div className="relative">
        <Search className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-fg-subtle" />
        <input
          autoFocus
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder="Search trackers…"
          aria-label="Search trackers"
          className="h-12 w-full rounded-2xl border border-line bg-input pl-10 pr-4 text-[15px] outline-none transition focus:border-brand focus:ring-4 focus:ring-brand/15"
          onKeyDown={(e) => {
            const first = list[0];
            if (e.key === "Enter" && first !== undefined) {
              close();
              openEntry(first);
            }
          }}
        />
      </div>
      <div className="-mx-2 max-h-[55dvh] space-y-0.5 overflow-y-auto">
        {list.map((t) => (
          <div key={t.id} className="flex items-center gap-3 rounded-2xl px-2 py-2 transition-colors hover:bg-input">
            <button
              type="button"
              className="flex min-w-0 flex-1 items-center gap-3 text-left"
              onClick={() => {
                close();
                openEntry(t);
              }}
            >
              <IconChip icon={t.icon} color={t.color} size="sm" />
              <div className="min-w-0">
                <div className="truncate text-sm font-medium">{t.name}</div>
                <div className="text-xs text-fg-subtle">{KINDS[t.kind].label}</div>
              </div>
            </button>
            <QuickAction tracker={t} />
          </div>
        ))}
        {list.length === 0 && !trackers.isLoading ? <p className="px-2 py-6 text-center text-sm text-fg-muted">No trackers match.</p> : null}
      </div>
      <button
        type="button"
        onClick={() => {
          close();
          openTrackerForm();
        }}
        className="flex w-full items-center justify-center gap-2 rounded-2xl border border-dashed border-line-strong py-3 text-sm text-fg-muted transition hover:border-brand hover:text-brand"
      >
        <Plus className="size-4" /> New tracker
      </button>
    </div>
  );
}
