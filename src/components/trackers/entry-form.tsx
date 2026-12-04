"use client";
import { Minus, Plus } from "lucide-react";
import { useMemo, useState } from "react";
import { toast } from "sonner";
import { Modal } from "@/components/ui/modal";
import { Button } from "@/components/ui/button";
import { Field, Input, Textarea } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import { IconChip } from "@/components/ui/icon";
import { useGroups, useSaveEntry, type EntryInput } from "@/hooks/queries";
import type { EntryDTO, FieldDef, TrackerDTO } from "@/lib/types";
import { formatCurrency, formatDuration } from "@/lib/format";
import { PropInputs, Stars } from "./prop-inputs";

export function toLocalInput(iso: string | Date): string {
  const d = typeof iso === "string" ? new Date(iso) : iso;
  const off = d.getTimezoneOffset() * 60_000;
  return new Date(d.getTime() - off).toISOString().slice(0, 16);
}

export function fromLocalInput(v: string): string {
  return new Date(v).toISOString();
}

export function useTrackerFields(tracker: TrackerDTO | null): FieldDef[] {
  const groups = useGroups();
  return useMemo(() => {
    if (tracker === null) return [];
    const group = groups.data?.find((g) => g.id === tracker.groupId);
    const own = new Set(tracker.fields.map((f) => f.key));
    return [...(group?.fields ?? []).filter((f) => !own.has(f.key)), ...tracker.fields];
  }, [groups.data, tracker]);
}

const num = (s: string): number | null => (s.trim() === "" || Number.isNaN(Number(s)) ? null : Number(s));

interface EntryFormProps {
  tracker: TrackerDTO;
  entry?: EntryDTO | null;
  open: boolean;
  onOpenChange: (o: boolean) => void;
}

export function EntryFormModal({ tracker, entry, open, onOpenChange }: EntryFormProps) {
  return (
    <Modal open={open} onOpenChange={onOpenChange} title={entry ? "Edit entry" : `Log ${tracker.name}`} size="md">
      {open ? <EntryFormBody key={entry?.id ?? "new"} tracker={tracker} entry={entry ?? null} onDone={() => onOpenChange(false)} /> : null}
    </Modal>
  );
}

function EntryFormBody({ tracker, entry, onDone }: { tracker: TrackerDTO; entry: EntryDTO | null; onDone: () => void }) {
  const fields = useTrackerFields(tracker);
  const save = useSaveEntry(tracker.id);
  const { kind, config } = tracker;
  const initialSeconds = entry?.value ?? 0;

  const [when, setWhen] = useState(toLocalInput(entry?.timestamp ?? new Date()));
  const [endWhen, setEndWhen] = useState(entry?.endedAt !== null && entry?.endedAt !== undefined ? toLocalInput(entry.endedAt) : "");
  const [h, setH] = useState(String(Math.floor(initialSeconds / 3600) || ""));
  const [m, setM] = useState(String(Math.floor((initialSeconds % 3600) / 60) || ""));
  const [value, setValue] = useState(entry?.value !== null && entry?.value !== undefined ? String(entry.value) : kind === "counter" ? String(config.step ?? 1) : "");
  const [rating, setRating] = useState(entry?.value ?? 0);
  const [note, setNote] = useState(entry?.note ?? "");
  const [tags, setTags] = useState(entry?.tags.join(", ") ?? "");
  const [props, setProps] = useState<Record<string, unknown>>(entry?.props ?? {});
  const [volume, setVolume] = useState(entry?.fuel?.volume !== undefined ? String(entry.fuel.volume) : "");
  const [unitPrice, setUnitPrice] = useState(entry?.fuel?.unitPrice !== null && entry?.fuel?.unitPrice !== undefined ? String(entry.fuel.unitPrice) : "");
  const [odometer, setOdometer] = useState(entry?.fuel?.odometer !== null && entry?.fuel?.odometer !== undefined ? String(entry.fuel.odometer) : "");
  const [fullTank, setFullTank] = useState(entry?.fuel?.fullTank ?? true);
  const [station, setStation] = useState(entry?.fuel?.station ?? "");

  const useWindow = kind === "timer" && entry !== null;
  const fuelTotal = useMemo(() => {
    const v = num(volume);
    const p = num(unitPrice);
    return v !== null && p !== null ? Math.round(v * p * 100) / 100 : null;
  }, [volume, unitPrice]);

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    const data: Partial<EntryInput> = {
      timestamp: fromLocalInput(when),
      note,
      tags: tags.split(",").map((t) => t.trim()).filter((t) => t !== ""),
      props,
    };
    if (kind === "timer" || kind === "duration") {
      if (useWindow && endWhen !== "") {
        data.endedAt = fromLocalInput(endWhen);
        data.value = null;
      } else {
        const secs = (num(h) ?? 0) * 3600 + (num(m) ?? 0) * 60;
        if (secs <= 0) return toast.error("Enter a duration");
        data.value = secs;
        data.endedAt = null;
      }
    } else if (kind === "rating") {
      if (rating <= 0) return toast.error("Pick a rating");
      data.value = rating;
    } else if (kind === "fuel") {
      const v = num(volume);
      if (v === null || v <= 0) return toast.error("Enter the fuel volume");
      data.fuel = { volume: v, unitPrice: num(unitPrice), odometer: num(odometer), fullTank, station: station === "" ? undefined : station };
      data.value = num(value) ?? fuelTotal;
    } else if (kind === "occurrence" || kind === "event") {
      data.value = num(value) ?? 1;
    } else {
      const v = num(value);
      if (v === null) return toast.error("Enter a value");
      data.value = v;
    }
    save.mutate(
      { id: entry?.id, data },
      {
        onSuccess: () => {
          toast.success(entry ? "Entry updated" : "Logged", { description: tracker.name });
          onDone();
        },
      },
    );
  };

  const step = config.step ?? 1;
  return (
    <form onSubmit={submit} className="space-y-5">
      <div className="flex items-center gap-3 rounded-2xl bg-input p-3">
        <IconChip icon={tracker.icon} color={tracker.color} size="md" />
        <div className="min-w-0">
          <div className="truncate font-medium">{tracker.name}</div>
          <div className="text-xs text-fg-subtle">{entry ? "Editing entry" : "New entry"}</div>
        </div>
      </div>

      {(kind === "timer" || kind === "duration") && !useWindow ? (
        <div className="grid grid-cols-2 gap-3">
          <Field label="Hours" htmlFor="e-h">
            <Input id="e-h" type="number" inputMode="numeric" min={0} value={h} onChange={(e) => setH(e.target.value)} className="h-14 text-center text-2xl font-semibold tabular" placeholder="0" />
          </Field>
          <Field label="Minutes" htmlFor="e-m">
            <Input id="e-m" type="number" inputMode="numeric" min={0} max={59} value={m} onChange={(e) => setM(e.target.value)} className="h-14 text-center text-2xl font-semibold tabular" placeholder="0" autoFocus />
          </Field>
          <div className="col-span-2 flex flex-wrap gap-2">
            {[15, 30, 45, 60, 90, 120].map((mins) => (
              <button key={mins} type="button" onClick={() => { setH(String(Math.floor(mins / 60) || "")); setM(String(mins % 60 || "")); }} className="h-8 rounded-full border border-line px-3 text-xs text-fg-muted transition hover:border-brand hover:text-brand">
                {formatDuration(mins * 60, { compact: true })}
              </button>
            ))}
          </div>
        </div>
      ) : null}

      {kind === "rating" ? (
        <div className="flex flex-col items-center gap-2 py-2">
          <Stars value={rating} max={config.ratingMax ?? 5} onChange={setRating} color={tracker.color} size="lg" />
          <span className="text-sm text-fg-muted tabular">{rating > 0 ? `${rating} / ${config.ratingMax ?? 5}` : "Tap to rate"}</span>
        </div>
      ) : null}

      {kind === "counter" || kind === "amount" || kind === "number" ? (
        <div className="flex items-center gap-3">
          {kind === "counter" ? (
            <Button type="button" variant="secondary" size="icon" aria-label="Decrease" onClick={() => setValue(String((num(value) ?? 0) - step))}>
              <Minus />
            </Button>
          ) : null}
          <div className="relative flex-1">
            <Input
              aria-label="Value"
              type="number"
              inputMode="decimal"
              step="any"
              autoFocus
              value={value}
              onChange={(e) => setValue(e.target.value)}
              placeholder="0"
              className="h-16 text-center text-3xl font-semibold tracking-tight tabular"
            />
            <span className="pointer-events-none absolute right-4 top-1/2 -translate-y-1/2 text-sm text-fg-subtle">
              {kind === "amount" ? config.currency : config.unit}
            </span>
          </div>
          {kind === "counter" ? (
            <Button type="button" variant="secondary" size="icon" aria-label="Increase" onClick={() => setValue(String((num(value) ?? 0) + step))}>
              <Plus />
            </Button>
          ) : null}
        </div>
      ) : null}

      {kind === "fuel" ? (
        <div className="grid grid-cols-2 gap-3">
          <Field label={`Volume (${config.volumeUnit ?? "L"})`} htmlFor="f-vol">
            <Input id="f-vol" type="number" inputMode="decimal" step="any" autoFocus value={volume} onChange={(e) => setVolume(e.target.value)} />
          </Field>
          <Field label={`Price / ${config.volumeUnit ?? "L"}`} htmlFor="f-price">
            <Input id="f-price" type="number" inputMode="decimal" step="any" value={unitPrice} onChange={(e) => setUnitPrice(e.target.value)} />
          </Field>
          <Field label={`Total (${config.currency ?? "USD"})`} htmlFor="f-total" hint={fuelTotal !== null && value === "" ? `Auto: ${formatCurrency(fuelTotal, config.currency)}` : undefined}>
            <Input id="f-total" type="number" inputMode="decimal" step="any" value={value} onChange={(e) => setValue(e.target.value)} placeholder={fuelTotal !== null ? String(fuelTotal) : ""} />
          </Field>
          <Field label={`Odometer (${config.distanceUnit ?? "km"})`} htmlFor="f-odo">
            <Input id="f-odo" type="number" inputMode="decimal" step="any" value={odometer} onChange={(e) => setOdometer(e.target.value)} />
          </Field>
          <Field label="Station" htmlFor="f-station">
            <Input id="f-station" value={station} onChange={(e) => setStation(e.target.value)} placeholder="Optional" />
          </Field>
          <Field label="Filled to full">
            <div className="flex h-11 items-center gap-3">
              <Switch checked={fullTank} onCheckedChange={setFullTank} label="Full tank" />
              <span className="text-xs text-fg-subtle">Needed for efficiency</span>
            </div>
          </Field>
        </div>
      ) : null}

      <div className="grid gap-3 sm:grid-cols-2">
        <Field label={useWindow ? "Started" : "When"} htmlFor="e-when">
          <Input id="e-when" type="datetime-local" value={when} onChange={(e) => setWhen(e.target.value)} required />
        </Field>
        {useWindow ? (
          <Field label="Ended" htmlFor="e-end">
            <Input id="e-end" type="datetime-local" value={endWhen} onChange={(e) => setEndWhen(e.target.value)} />
          </Field>
        ) : (
          <Field label="Tags" htmlFor="e-tags" hint="Comma separated">
            <Input id="e-tags" value={tags} onChange={(e) => setTags(e.target.value)} placeholder="morning, gym" />
          </Field>
        )}
      </div>

      <PropInputs fields={fields} value={props} onChange={setProps} />

      <Field label="Note" htmlFor="e-note">
        <Textarea id="e-note" value={note} onChange={(e) => setNote(e.target.value)} placeholder="Anything worth remembering…" rows={3} />
      </Field>

      <div className="flex gap-2 pt-1">
        <Button type="button" variant="secondary" className="flex-1" onClick={onDone}>
          Cancel
        </Button>
        <Button type="submit" className="flex-1" loading={save.isPending}>
          {entry ? "Save changes" : "Log entry"}
        </Button>
      </div>
    </form>
  );
}
