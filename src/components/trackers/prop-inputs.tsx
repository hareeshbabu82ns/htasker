"use client";
import { Star } from "lucide-react";
import { Field, Input, Select, Textarea } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import type { FieldDef } from "@/lib/types";
import { cn } from "@/lib/utils";

export function Stars({ value, max = 5, onChange, color = "#facc15", size = "md" }: { value: number; max?: number; onChange?: (v: number) => void; color?: string; size?: "sm" | "md" | "lg" }) {
  const dim = size === "lg" ? "size-10" : size === "md" ? "size-7" : "size-4";
  return (
    <div className="flex flex-wrap items-center gap-1" role={onChange !== undefined ? "radiogroup" : undefined}>
      {Array.from({ length: max }, (_, i) => i + 1).map((n) => (
        <button
          key={n}
          type="button"
          disabled={onChange === undefined}
          aria-label={`${n} of ${max}`}
          onClick={() => onChange?.(n === value ? 0 : n)}
          className="transition-transform duration-200 enabled:hover:scale-110 enabled:active:scale-95 disabled:cursor-default"
        >
          <Star className={cn(dim, "transition-colors")} fill={n <= value ? color : "transparent"} stroke={n <= value ? color : "var(--fg-subtle)"} strokeWidth={1.6} />
        </button>
      ))}
    </div>
  );
}

function asString(v: unknown): string {
  if (v === undefined || v === null) return "";
  if (Array.isArray(v)) return v.join(", ");
  return String(v);
}

export function PropInputs({ fields, value, onChange }: { fields: FieldDef[]; value: Record<string, unknown>; onChange: (v: Record<string, unknown>) => void }) {
  if (fields.length === 0) return null;
  const set = (key: string, v: unknown) => onChange({ ...value, [key]: v });
  return (
    <div className="grid gap-4 sm:grid-cols-2">
      {fields.map((f) => {
        const id = `prop-${f.key}`;
        const label = `${f.label}${f.required === true ? " *" : ""}`;
        const v = value[f.key];
        switch (f.type) {
          case "longtext":
            return (
              <Field key={f.key} label={label} htmlFor={id} className="sm:col-span-2">
                <Textarea id={id} value={asString(v)} onChange={(e) => set(f.key, e.target.value)} />
              </Field>
            );
          case "number":
            return (
              <Field key={f.key} label={f.unit !== undefined ? `${label} (${f.unit})` : label} htmlFor={id}>
                <Input id={id} type="number" inputMode="decimal" step="any" value={asString(v)} onChange={(e) => set(f.key, e.target.value === "" ? undefined : Number(e.target.value))} />
              </Field>
            );
          case "select":
            return (
              <Field key={f.key} label={label} htmlFor={id}>
                <Select id={id} value={asString(v)} onChange={(e) => set(f.key, e.target.value === "" ? undefined : e.target.value)}>
                  <option value="">—</option>
                  {(f.options ?? []).map((o) => (
                    <option key={o}>{o}</option>
                  ))}
                </Select>
              </Field>
            );
          case "multiselect": {
            const selected = Array.isArray(v) ? v.map(String) : [];
            return (
              <Field key={f.key} label={label} className="sm:col-span-2">
                <div className="flex flex-wrap gap-2">
                  {(f.options ?? []).map((o) => {
                    const on = selected.includes(o);
                    return (
                      <button
                        key={o}
                        type="button"
                        aria-pressed={on}
                        onClick={() => set(f.key, on ? selected.filter((s) => s !== o) : [...selected, o])}
                        className={cn("h-9 rounded-full border px-3.5 text-sm transition-all", on ? "border-brand bg-brand-soft text-brand" : "border-line text-fg-muted hover:border-line-strong")}
                      >
                        {o}
                      </button>
                    );
                  })}
                </div>
              </Field>
            );
          }
          case "boolean":
            return (
              <Field key={f.key} label={label}>
                <div className="flex h-11 items-center">
                  <Switch checked={v === true} onCheckedChange={(c) => set(f.key, c)} label={f.label} />
                </div>
              </Field>
            );
          case "date":
            return (
              <Field key={f.key} label={label} htmlFor={id}>
                <Input id={id} type="date" value={asString(v).slice(0, 10)} onChange={(e) => set(f.key, e.target.value === "" ? undefined : e.target.value)} />
              </Field>
            );
          case "rating":
            return (
              <Field key={f.key} label={label}>
                <Stars value={typeof v === "number" ? v : 0} onChange={(n) => set(f.key, n === 0 ? undefined : n)} />
              </Field>
            );
          case "url":
            return (
              <Field key={f.key} label={label} htmlFor={id}>
                <Input id={id} type="url" inputMode="url" placeholder="https://" value={asString(v)} onChange={(e) => set(f.key, e.target.value)} />
              </Field>
            );
          default:
            return (
              <Field key={f.key} label={label} htmlFor={id}>
                <Input id={id} value={asString(v)} onChange={(e) => set(f.key, e.target.value)} />
              </Field>
            );
        }
      })}
    </div>
  );
}

export function PropChips({ fields, props }: { fields: FieldDef[]; props: Record<string, unknown> }) {
  const entries = Object.entries(props).filter(([, v]) => v !== undefined && v !== null && v !== "" && !(Array.isArray(v) && v.length === 0));
  if (entries.length === 0) return null;
  const byKey = new Map(fields.map((f) => [f.key, f]));
  return (
    <div className="flex flex-wrap gap-1.5">
      {entries.map(([k, v]) => {
        const f = byKey.get(k);
        let text = asString(v);
        if (typeof v === "boolean") text = v ? "Yes" : "No";
        if (f?.type === "rating" && typeof v === "number") text = "★".repeat(v);
        if (f?.type === "number" && f.unit !== undefined) text = `${text} ${f.unit}`;
        return (
          <span key={k} className="inline-flex max-w-full items-center gap-1 truncate rounded-lg bg-input px-2 py-1 text-[11px]">
            <span className="text-fg-subtle">{f?.label ?? k}</span>
            <span className="truncate font-medium text-fg">{text}</span>
          </span>
        );
      })}
    </div>
  );
}
