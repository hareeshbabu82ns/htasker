"use client";
import { ArrowLeft, Check } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import { useRouter } from "next/navigation";
import { useState, type ReactNode } from "react";
import { toast } from "sonner";
import { Modal } from "@/components/ui/modal";
import { Button } from "@/components/ui/button";
import { Field, Input, Select, Textarea } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import { IconChip } from "@/components/ui/icon";
import { Segmented } from "@/components/ui/segmented";
import { useGroups, useSaveTracker } from "@/hooks/queries";
import { KINDS } from "@/lib/kinds";
import { AGGREGATIONS, TRACKER_KINDS, type Aggregation, type FieldDef, type Goal, type TrackerConfig, type TrackerDTO, type TrackerKind } from "@/lib/types";
import { cn } from "@/lib/utils";
import { ColorPicker, IconPicker } from "./pickers";
import { FieldEditor } from "./field-editor";

const AGG_LABEL: Record<Aggregation, string> = { sum: "Sum", avg: "Average", last: "Latest value", max: "Maximum", min: "Minimum", count: "Number of entries" };

function Section({ title, description, children }: { title: string; description?: string; children: ReactNode }) {
  return (
    <section className="space-y-3">
      <div>
        <h3 className="text-sm font-semibold">{title}</h3>
        {description !== undefined ? <p className="text-xs text-fg-subtle">{description}</p> : null}
      </div>
      {children}
    </section>
  );
}

export function TrackerFormModal({ open, onOpenChange, tracker, defaultGroupId }: { open: boolean; onOpenChange: (o: boolean) => void; tracker?: TrackerDTO | null; defaultGroupId?: string | null }) {
  return (
    <Modal open={open} onOpenChange={onOpenChange} title={tracker ? "Edit tracker" : "New tracker"} description={tracker ? undefined : "Track anything — pick what kind of thing you're measuring."} size="lg">
      {open ? <TrackerFormBody tracker={tracker ?? null} defaultGroupId={defaultGroupId ?? null} onDone={() => onOpenChange(false)} /> : null}
    </Modal>
  );
}

function KindPicker({ onPick }: { onPick: (k: TrackerKind) => void }) {
  return (
    <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
      {TRACKER_KINDS.map((k, i) => {
        const meta = KINDS[k];
        return (
          <motion.button
            key={k}
            type="button"
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: i * 0.03, duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
            onClick={() => onPick(k)}
            className="group flex items-start gap-3 rounded-2xl border border-line bg-input/40 p-3.5 text-left transition-all duration-300 hover:-translate-y-0.5 hover:border-line-strong hover:bg-card-hover hover:shadow-card"
          >
            <IconChip icon={meta.icon} color={meta.color} size="md" className="transition-transform duration-300 group-hover:scale-105" />
            <div className="min-w-0">
              <div className="font-medium">{meta.label}</div>
              <div className="text-xs text-fg-muted">{meta.tagline}</div>
              <div className="mt-1.5 truncate text-[11px] text-fg-subtle">{meta.examples.join(" · ")}</div>
            </div>
          </motion.button>
        );
      })}
    </div>
  );
}

function TrackerFormBody({ tracker, defaultGroupId, onDone }: { tracker: TrackerDTO | null; defaultGroupId: string | null; onDone: () => void }) {
  const router = useRouter();
  const groups = useGroups();
  const save = useSaveTracker();
  const [kind, setKind] = useState<TrackerKind | null>(tracker?.kind ?? null);
  const [name, setName] = useState(tracker?.name ?? "");
  const [description, setDescription] = useState(tracker?.description ?? "");
  const [icon, setIcon] = useState(tracker?.icon ?? "activity");
  const [color, setColor] = useState(tracker?.color ?? "#7c5cff");
  const [groupId, setGroupId] = useState<string | null>(tracker?.groupId ?? defaultGroupId);
  const [config, setConfig] = useState<TrackerConfig>(tracker?.config ?? {});
  const [goalOn, setGoalOn] = useState(tracker?.goal !== null && tracker?.goal !== undefined);
  const [goal, setGoal] = useState<Goal>(tracker?.goal ?? { target: 1, period: "day", direction: "atLeast" });
  const [fields, setFields] = useState<FieldDef[]>(tracker?.fields ?? []);
  const [pinned, setPinned] = useState(tracker?.pinned ?? false);

  const pickKind = (k: TrackerKind) => {
    setKind(k);
    setIcon(KINDS[k].icon);
    setColor(KINDS[k].color);
    setConfig(KINDS[k].defaults);
  };

  const group = groups.data?.find((g) => g.id === groupId);
  const patchConfig = (p: Partial<TrackerConfig>) => setConfig((c) => ({ ...c, ...p }));

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    if (kind === null) return;
    const cleanConfig = Object.fromEntries(Object.entries(config).filter(([, v]) => v !== "" && v !== undefined && !(typeof v === "number" && Number.isNaN(v))));
    const data = { name, description, icon, color, groupId, config: cleanConfig, fields, pinned, goal: goalOn ? goal : null };
    save.mutate(
      { id: tracker?.id, data: tracker ? data : { ...data, kind } },
      {
        onSuccess: (saved) => {
          toast.success(tracker ? "Tracker updated" : "Tracker created", { description: saved.name });
          onDone();
          if (!tracker) router.push(`/trackers/${saved.id}`);
        },
      },
    );
  };

  return (
    <AnimatePresence mode="wait" initial={false}>
      {kind === null ? (
        <motion.div key="kind" initial={{ opacity: 0, x: -16 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -16 }} transition={{ duration: 0.25 }}>
          <KindPicker onPick={pickKind} />
        </motion.div>
      ) : (
        <motion.form key="details" onSubmit={submit} initial={{ opacity: 0, x: 16 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: 16 }} transition={{ duration: 0.25 }} className="space-y-7">
          <div className="flex items-center gap-3 rounded-2xl bg-input p-3">
            <IconChip icon={icon} color={color} size="lg" />
            <div className="min-w-0 flex-1">
              <div className="truncate font-semibold">{name === "" ? "Untitled tracker" : name}</div>
              <div className="text-xs text-fg-muted">{KINDS[kind].label} · {KINDS[kind].tagline}</div>
            </div>
            {tracker === null ? (
              <Button type="button" variant="ghost" size="sm" onClick={() => setKind(null)}>
                <ArrowLeft /> Change
              </Button>
            ) : null}
          </div>

          <Section title="Basics">
            <div className="grid gap-3 sm:grid-cols-2">
              <Field label="Name" htmlFor="t-name">
                <Input id="t-name" value={name} onChange={(e) => setName(e.target.value)} placeholder={KINDS[kind].examples[0]} required autoFocus maxLength={80} />
              </Field>
              <Field label="Group" htmlFor="t-group" hint={group !== undefined && group.fields.length > 0 ? `Adds ${group.fields.length} shared properties` : undefined}>
                <Select id="t-group" value={groupId ?? ""} onChange={(e) => setGroupId(e.target.value === "" ? null : e.target.value)}>
                  <option value="">No group</option>
                  {(groups.data ?? []).map((g) => (
                    <option key={g.id} value={g.id}>
                      {g.name}
                    </option>
                  ))}
                </Select>
              </Field>
              <Field label="Description" htmlFor="t-desc" className="sm:col-span-2">
                <Textarea id="t-desc" rows={2} value={description} onChange={(e) => setDescription(e.target.value)} placeholder="Optional" />
              </Field>
            </div>
          </Section>

          <Section title="Appearance">
            <ColorPicker value={color} onChange={setColor} />
            <IconPicker value={icon} onChange={setIcon} color={color} />
          </Section>

          <Section title="Settings">
            <div className="grid gap-3 sm:grid-cols-2">
              {kind === "number" ? (
                <Field label="Unit" htmlFor="t-unit">
                  <Input id="t-unit" value={config.unit ?? ""} onChange={(e) => patchConfig({ unit: e.target.value })} placeholder="kg, steps, mmHg…" />
                </Field>
              ) : null}
              {kind === "amount" || kind === "fuel" ? (
                <Field label="Currency" htmlFor="t-cur">
                  <Input id="t-cur" value={config.currency ?? "USD"} maxLength={3} onChange={(e) => patchConfig({ currency: e.target.value.toUpperCase() })} />
                </Field>
              ) : null}
              {kind === "counter" ? (
                <Field label="Step per tap" htmlFor="t-step">
                  <Input id="t-step" type="number" min={0.001} step="any" value={config.step ?? 1} onChange={(e) => patchConfig({ step: Number(e.target.value) })} />
                </Field>
              ) : null}
              {kind === "counter" ? (
                <Field label="Unit" htmlFor="t-unit2">
                  <Input id="t-unit2" value={config.unit ?? ""} onChange={(e) => patchConfig({ unit: e.target.value })} placeholder="glasses, reps…" />
                </Field>
              ) : null}
              {kind === "rating" ? (
                <Field label="Scale">
                  <Segmented value={String(config.ratingMax ?? 5)} onChange={(v) => patchConfig({ ratingMax: Number(v) })} options={[{ value: "5", label: "1–5" }, { value: "10", label: "1–10" }]} />
                </Field>
              ) : null}
              {kind === "fuel" ? (
                <>
                  <Field label="Distance">
                    <Segmented value={config.distanceUnit ?? "km"} onChange={(v) => patchConfig({ distanceUnit: v })} options={[{ value: "km", label: "Kilometres" }, { value: "mi", label: "Miles" }]} />
                  </Field>
                  <Field label="Volume">
                    <Segmented value={config.volumeUnit ?? "L"} onChange={(v) => patchConfig({ volumeUnit: v })} options={[{ value: "L", label: "Litres" }, { value: "gal", label: "Gallons" }]} />
                  </Field>
                </>
              ) : null}
              {kind === "number" || kind === "amount" ? (
                <Field label="Decimals" htmlFor="t-dec">
                  <Input id="t-dec" type="number" min={0} max={6} value={config.decimals ?? 2} onChange={(e) => patchConfig({ decimals: Number(e.target.value) })} />
                </Field>
              ) : null}
              <Field label="Summarise periods by" htmlFor="t-agg">
                <Select id="t-agg" value={config.aggregation ?? KINDS[kind].aggregation} onChange={(e) => patchConfig({ aggregation: AGGREGATIONS.find((a) => a === e.target.value) })}>
                  {AGGREGATIONS.map((a) => (
                    <option key={a} value={a}>
                      {AGG_LABEL[a]}
                    </option>
                  ))}
                </Select>
              </Field>
              <Field label="Pin to dashboard">
                <div className="flex h-11 items-center">
                  <Switch checked={pinned} onCheckedChange={setPinned} label="Pin to dashboard" />
                </div>
              </Field>
            </div>
          </Section>

          <Section title="Goal" description="Get a progress ring and streak motivation.">
            <div className="flex items-center gap-3">
              <Switch checked={goalOn} onCheckedChange={setGoalOn} label="Enable goal" />
              <span className="text-sm text-fg-muted">{goalOn ? "Goal enabled" : "No goal"}</span>
            </div>
            <AnimatePresence initial={false}>
              {goalOn ? (
                <motion.div initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: "auto" }} exit={{ opacity: 0, height: 0 }} className="overflow-hidden">
                  <div className="grid gap-3 pt-1 sm:grid-cols-3">
                    <Field label="Direction">
                      <Segmented value={goal.direction} onChange={(v) => setGoal({ ...goal, direction: v })} options={[{ value: "atLeast", label: "At least" }, { value: "atMost", label: "At most" }]} />
                    </Field>
                    <Field label={kind === "timer" || kind === "duration" ? "Target (minutes)" : "Target"} htmlFor="g-target">
                      <Input
                        id="g-target"
                        type="number"
                        min={0}
                        step="any"
                        value={kind === "timer" || kind === "duration" ? goal.target / 60 : goal.target}
                        onChange={(e) => setGoal({ ...goal, target: Number(e.target.value) * (kind === "timer" || kind === "duration" ? 60 : 1) })}
                      />
                    </Field>
                    <Field label="Per">
                      <Segmented value={goal.period} onChange={(v) => setGoal({ ...goal, period: v })} options={[{ value: "day", label: "Day" }, { value: "week", label: "Week" }, { value: "month", label: "Month" }]} />
                    </Field>
                  </div>
                </motion.div>
              ) : null}
            </AnimatePresence>
          </Section>

          <Section title="Custom properties" description="Extra details captured with every entry, e.g. location, mood, brand.">
            <FieldEditor value={fields} onChange={setFields} inherited={group?.fields ?? []} />
          </Section>

          <div className={cn("sticky bottom-0 -mx-6 flex gap-2 border-t border-line bg-bg-elevated/95 px-6 py-4 backdrop-blur max-md:-mx-5 max-md:px-5")}>
            <Button type="button" variant="secondary" className="flex-1 md:flex-none" onClick={onDone}>
              Cancel
            </Button>
            <Button type="submit" className="flex-1 md:ml-auto md:flex-none" loading={save.isPending}>
              <Check /> {tracker ? "Save changes" : "Create tracker"}
            </Button>
          </div>
        </motion.form>
      )}
    </AnimatePresence>
  );
}
