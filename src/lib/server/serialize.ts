import "server-only";
import type { EntryDoc, FieldDefDoc, GroupDoc, TrackerDoc } from "@/models";
import { FIELD_TYPES, TRACKER_KINDS, type EntryDTO, type FieldDef, type Goal, type GroupDTO, type TrackerConfig, type TrackerDTO, type TrackerKind } from "@/lib/types";
import { goalSchema, trackerConfigSchema } from "@/lib/schemas";

function toFieldDefs(fields: FieldDefDoc[]): FieldDef[] {
  return fields.flatMap((f) => {
    const type = FIELD_TYPES.find((t) => t === f.type);
    if (type === undefined) return [];
    const def: FieldDef = { key: f.key, label: f.label, type };
    if (f.options !== undefined && f.options.length > 0) def.options = f.options;
    if (f.unit !== undefined && f.unit !== "") def.unit = f.unit;
    if (f.required === true) def.required = true;
    return [def];
  });
}

export function toKind(kind: string): TrackerKind {
  return TRACKER_KINDS.find((k) => k === kind) ?? "number";
}

export function toGroupDTO(doc: GroupDoc, trackerCount?: number): GroupDTO {
  return {
    id: doc._id.toString(),
    name: doc.name,
    description: doc.description,
    icon: doc.icon,
    color: doc.color,
    fields: toFieldDefs(doc.fields),
    order: doc.order,
    trackerCount,
    createdAt: doc.createdAt.toISOString(),
    updatedAt: doc.updatedAt.toISOString(),
  };
}

export function toEntryDTO(doc: EntryDoc): EntryDTO {
  return {
    id: doc._id.toString(),
    trackerId: doc.trackerId.toString(),
    timestamp: doc.timestamp.toISOString(),
    endedAt: doc.endedAt?.toISOString() ?? null,
    value: doc.value ?? null,
    note: doc.note,
    tags: doc.tags,
    props: doc.props ?? {},
    fuel:
      doc.fuel === null || doc.fuel === undefined
        ? null
        : {
            volume: doc.fuel.volume,
            unitPrice: doc.fuel.unitPrice ?? null,
            odometer: doc.fuel.odometer ?? null,
            fullTank: doc.fuel.fullTank,
            station: doc.fuel.station,
          },
    source: doc.source,
    createdAt: doc.createdAt.toISOString(),
    updatedAt: doc.updatedAt.toISOString(),
  };
}

export function toTrackerDTO(doc: TrackerDoc, runningEntry: EntryDoc | null = null): TrackerDTO {
  const config: TrackerConfig = trackerConfigSchema.safeParse(doc.config).data ?? {};
  const goal: Goal | null = doc.goal === null ? null : (goalSchema.safeParse(doc.goal).data ?? null);
  return {
    id: doc._id.toString(),
    name: doc.name,
    slug: doc.slug,
    description: doc.description,
    kind: toKind(doc.kind),
    icon: doc.icon,
    color: doc.color,
    groupId: doc.groupId?.toString() ?? null,
    config,
    fields: toFieldDefs(doc.fields),
    goal,
    pinned: doc.pinned,
    archived: doc.archived,
    order: doc.order,
    runningEntry: runningEntry === null ? null : toEntryDTO(runningEntry),
    createdAt: doc.createdAt.toISOString(),
    updatedAt: doc.updatedAt.toISOString(),
  };
}
