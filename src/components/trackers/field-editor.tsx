"use client";
import { GripVertical, Plus, Trash2 } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import { Button } from "@/components/ui/button";
import { Input, Select } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import { FIELD_TYPES, type FieldDef, type FieldType } from "@/lib/types";

const TYPE_LABELS: Record<FieldType, string> = {
  text: "Short text",
  longtext: "Long text",
  number: "Number",
  select: "Single choice",
  multiselect: "Multiple choice",
  boolean: "Yes / No",
  date: "Date",
  rating: "Rating (1–5)",
  url: "Link",
};

function keyFrom(label: string, taken: Set<string>): string {
  const base = label.toLowerCase().replace(/[^a-z0-9]+/g, "_").replace(/^_+|_+$/g, "").replace(/^(\d)/, "f_$1").slice(0, 32) || "field";
  let key = base;
  for (let i = 2; taken.has(key); i++) key = `${base}_${i}`;
  return key;
}

interface Draft extends FieldDef {
  optionsText?: string;
}

export function FieldEditor({ value, onChange, inherited = [] }: { value: FieldDef[]; onChange: (f: FieldDef[]) => void; inherited?: FieldDef[] }) {
  const update = (i: number, patch: Partial<Draft>) => {
    const next = value.map((f, idx) => (idx === i ? { ...f, ...patch } : f));
    onChange(next);
  };
  const add = () => {
    const taken = new Set([...value, ...inherited].map((f) => f.key));
    onChange([...value, { key: keyFrom(`field ${value.length + 1}`, taken), label: `Field ${value.length + 1}`, type: "text" }]);
  };
  return (
    <div className="space-y-2">
      {inherited.length > 0 ? (
        <div className="flex flex-wrap gap-1.5 rounded-2xl bg-input p-3 text-xs text-fg-muted">
          <span className="mr-1 font-medium">From group:</span>
          {inherited.map((f) => (
            <span key={f.key} className="rounded-full border border-line px-2 py-0.5">
              {f.label}
            </span>
          ))}
        </div>
      ) : null}
      <AnimatePresence initial={false}>
        {value.map((f, i) => (
          <motion.div
            key={i}
            layout
            initial={{ opacity: 0, y: -6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, height: 0, marginTop: 0 }}
            className="rounded-2xl border border-line bg-input/50 p-3"
          >
            <div className="flex items-start gap-2">
              <GripVertical className="mt-3 size-4 shrink-0 text-fg-subtle" aria-hidden="true" />
              <div className="grid flex-1 gap-2 sm:grid-cols-[1fr_170px]">
                <Input
                  aria-label="Field label"
                  value={f.label}
                  onChange={(e) => {
                    const label = e.target.value;
                    const taken = new Set([...value.filter((_, idx) => idx !== i), ...inherited].map((x) => x.key));
                    update(i, { label, key: keyFrom(label, taken) });
                  }}
                  placeholder="Label"
                />
                <Select aria-label="Field type" value={f.type} onChange={(e) => update(i, { type: FIELD_TYPES.find((t) => t === e.target.value) ?? "text" })}>
                  {FIELD_TYPES.map((t) => (
                    <option key={t} value={t}>
                      {TYPE_LABELS[t]}
                    </option>
                  ))}
                </Select>
                {f.type === "select" || f.type === "multiselect" ? (
                  <Input
                    className="sm:col-span-2"
                    aria-label="Options"
                    placeholder="Options, comma separated (e.g. Small, Medium, Large)"
                    defaultValue={f.options?.join(", ") ?? ""}
                    onBlur={(e) => update(i, { options: e.target.value.split(",").map((s) => s.trim()).filter((s) => s !== "") })}
                  />
                ) : null}
                {f.type === "number" ? <Input aria-label="Unit" placeholder="Unit (optional)" value={f.unit ?? ""} onChange={(e) => update(i, { unit: e.target.value })} /> : null}
              </div>
              <Button type="button" variant="ghost" size="icon-sm" aria-label="Remove field" onClick={() => onChange(value.filter((_, idx) => idx !== i))}>
                <Trash2 />
              </Button>
            </div>
            <div className="mt-2 flex items-center justify-between pl-6 text-xs text-fg-subtle">
              <code className="font-mono">{f.key}</code>
              <label className="flex items-center gap-2">
                Required
                <Switch checked={f.required === true} onCheckedChange={(v) => update(i, { required: v })} label="Required" />
              </label>
            </div>
          </motion.div>
        ))}
      </AnimatePresence>
      <Button type="button" variant="outline" size="sm" onClick={add} className="w-full border-dashed">
        <Plus /> Add property
      </Button>
    </div>
  );
}
