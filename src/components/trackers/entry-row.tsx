"use client";
import { MoreHorizontal, Pencil, Trash2 } from "lucide-react";
import { IconChip } from "@/components/ui/icon";
import { MenuContent, MenuItem, MenuRoot, MenuTrigger } from "@/components/ui/menu";
import { useConfirm } from "@/components/ui/confirm";
import { useDeleteEntry } from "@/hooks/queries";
import { formatDuration, formatNumber, formatValue } from "@/lib/format";
import type { EntryDTO, FieldDef, TrackerDTO } from "@/lib/types";
import { PropChips, Stars } from "./prop-inputs";
import { LiveElapsed } from "./quick-action";

function EntryValue({ entry, tracker }: { entry: EntryDTO; tracker: TrackerDTO }) {
  if (entry.endedAt === null && tracker.kind === "timer" && entry.value === null) {
    return <LiveElapsed since={entry.timestamp} className="font-semibold text-danger" />;
  }
  if (tracker.kind === "rating" && entry.value !== null) return <Stars value={entry.value} max={tracker.config.ratingMax ?? 5} color={tracker.color} size="sm" />;
  if (tracker.kind === "occurrence" || tracker.kind === "event") return <span className="font-semibold">{entry.value !== null && entry.value !== 1 ? `${formatNumber(entry.value)}×` : "✓"}</span>;
  if (tracker.kind === "fuel" && entry.fuel !== null) {
    return (
      <span className="font-semibold tabular">
        {formatNumber(entry.fuel.volume)} {tracker.config.volumeUnit ?? "L"}
        <span className="ml-1.5 font-normal text-fg-muted">{formatValue(entry.value, "fuel", tracker.config)}</span>
      </span>
    );
  }
  return <span className="font-semibold tabular">{tracker.kind === "timer" || tracker.kind === "duration" ? formatDuration(entry.value ?? 0, { compact: true }) : formatValue(entry.value, tracker.kind, tracker.config)}</span>;
}

export function EntryRow({ entry, tracker, fields, onEdit, showTracker = false }: { entry: EntryDTO; tracker: TrackerDTO; fields: FieldDef[]; onEdit: () => void; showTracker?: boolean }) {
  const del = useDeleteEntry();
  const confirm = useConfirm();
  const d = new Date(entry.timestamp);
  return (
    <div className="group flex items-start gap-3 rounded-2xl px-3 py-3 transition-colors hover:bg-input">
      {showTracker ? (
        <IconChip icon={tracker.icon} color={tracker.color} size="sm" />
      ) : (
        <div className="w-11 shrink-0 text-center">
          <div className="text-[10px] font-semibold uppercase tracking-wider text-fg-subtle">{d.toLocaleDateString(undefined, { month: "short" })}</div>
          <div className="text-lg font-semibold leading-tight tabular">{d.getDate()}</div>
        </div>
      )}
      <button type="button" onClick={onEdit} className="min-w-0 flex-1 text-left">
        <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-0.5">
          <div className="flex min-w-0 items-center gap-2">
            {showTracker ? <span className="truncate text-sm font-medium">{tracker.name}</span> : null}
            <EntryValue entry={entry} tracker={tracker} />
          </div>
          <span className="text-xs text-fg-subtle tabular">
            {showTracker ? `${d.toLocaleDateString(undefined, { month: "short", day: "numeric" })} · ` : ""}
            {d.toLocaleTimeString(undefined, { hour: "numeric", minute: "2-digit" })}
            {entry.source !== "app" ? <span className="ml-1.5 rounded bg-input px-1 py-px text-[10px] uppercase">{entry.source}</span> : null}
          </span>
        </div>
        {entry.note !== "" ? <p className="mt-1 line-clamp-2 whitespace-pre-line text-sm text-fg-muted">{entry.note}</p> : null}
        {entry.fuel?.odometer !== null && entry.fuel?.odometer !== undefined ? (
          <p className="mt-0.5 text-xs text-fg-subtle tabular">
            Odometer {formatNumber(entry.fuel.odometer, 0)} {tracker.config.distanceUnit ?? "km"}
            {entry.fuel.fullTank ? " · Full tank" : " · Partial"}
            {entry.fuel.station !== undefined ? ` · ${entry.fuel.station}` : ""}
          </p>
        ) : null}
        <div className="mt-1.5 flex flex-wrap gap-1.5">
          {entry.tags.map((t) => (
            <span key={t} className="rounded-lg bg-brand-soft px-2 py-0.5 text-[11px] font-medium text-brand">
              #{t}
            </span>
          ))}
        </div>
        <div className="mt-1.5">
          <PropChips fields={fields} props={entry.props} />
        </div>
      </button>
      <MenuRoot>
        <MenuTrigger className="rounded-lg p-2 text-fg-subtle opacity-100 transition hover:bg-card-hover hover:text-fg md:opacity-0 md:group-hover:opacity-100 data-[state=open]:opacity-100" aria-label="Entry actions">
          <MoreHorizontal className="size-4" />
        </MenuTrigger>
        <MenuContent>
          <MenuItem icon={<Pencil />} onSelect={onEdit}>
            Edit
          </MenuItem>
          <MenuItem
            danger
            icon={<Trash2 />}
            onSelect={async () => {
              if (await confirm({ title: "Delete entry?", description: "This entry will be permanently removed.", confirmLabel: "Delete", danger: true })) del.mutate(entry.id);
            }}
          >
            Delete
          </MenuItem>
        </MenuContent>
      </MenuRoot>
    </div>
  );
}
