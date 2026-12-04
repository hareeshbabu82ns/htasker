import "server-only";
import Papa from "papaparse";
import { ObjectId } from "mongodb";
import { z } from "zod";
import { Entry, Group, Tracker, type EntryDoc, type GroupDoc, type TrackerDoc } from "@/models";
import { TRACKER_KINDS, type TrackerKind } from "@/lib/types";
import { fieldDefSchema, fuelSchema, goalSchema, trackerConfigSchema } from "@/lib/schemas";
import { KINDS } from "@/lib/kinds";
import { toEntryDTO, toGroupDTO, toKind, toTrackerDTO } from "../serialize";
import { createTracker } from "./trackers";
import { HttpError } from "../http";

export interface ExportFilter {
  trackerId?: ObjectId;
  from?: Date;
  to?: Date;
}

async function loadForExport(userId: string, filter: ExportFilter) {
  const trackerFilter: Record<string, unknown> = { userId };
  if (filter.trackerId !== undefined) trackerFilter._id = filter.trackerId;
  const trackers = await Tracker.find(trackerFilter).sort({ order: 1 }).lean<TrackerDoc[]>();
  const entryFilter: Record<string, unknown> = { userId, running: false, trackerId: { $in: trackers.map((t) => t._id) } };
  if (filter.from !== undefined || filter.to !== undefined) {
    entryFilter.timestamp = {
      ...(filter.from !== undefined ? { $gte: filter.from } : {}),
      ...(filter.to !== undefined ? { $lte: filter.to } : {}),
    };
  }
  const entries = await Entry.find(entryFilter).sort({ timestamp: 1 }).lean<EntryDoc[]>();
  const groupIds = [...new Set(trackers.flatMap((t) => (t.groupId === null ? [] : [t.groupId.toString()])))];
  const groups = await Group.find(
    filter.trackerId === undefined ? { userId } : { userId, _id: { $in: groupIds.map((id) => new ObjectId(id)) } },
  ).lean<GroupDoc[]>();
  return { trackers, entries, groups };
}

export async function exportJson(userId: string, filter: ExportFilter) {
  const { trackers, entries, groups } = await loadForExport(userId, filter);
  return {
    format: "htracker",
    version: 1,
    exportedAt: new Date().toISOString(),
    groups: groups.map((g) => toGroupDTO(g)),
    trackers: trackers.map((t) => toTrackerDTO(t)),
    entries: entries.map((e) => {
      const { id: _id, createdAt: _c, updatedAt: _u, ...rest } = toEntryDTO(e);
      return rest;
    }),
  };
}

export async function exportCsv(userId: string, filter: ExportFilter): Promise<string> {
  const { trackers, entries } = await loadForExport(userId, filter);
  const byId = new Map(trackers.map((t) => [t._id.toString(), t]));
  const propKeys = [...new Set(entries.flatMap((e) => Object.keys(e.props ?? {})))].sort();
  const rows = entries.map((e) => {
    const t = byId.get(e.trackerId.toString());
    const row: Record<string, string | number | boolean> = {
      tracker: t?.name ?? "",
      tracker_slug: t?.slug ?? "",
      kind: t?.kind ?? "",
      timestamp: e.timestamp.toISOString(),
      ended_at: e.endedAt?.toISOString() ?? "",
      value: e.value ?? "",
      note: e.note,
      tags: e.tags.join("|"),
      fuel_volume: e.fuel?.volume ?? "",
      fuel_unit_price: e.fuel?.unitPrice ?? "",
      fuel_odometer: e.fuel?.odometer ?? "",
      fuel_full_tank: e.fuel === null ? "" : e.fuel.fullTank,
      fuel_station: e.fuel?.station ?? "",
    };
    for (const key of propKeys) {
      const v = e.props?.[key];
      row[`prop.${key}`] = v === undefined || v === null ? "" : Array.isArray(v) ? v.join("|") : typeof v === "object" ? JSON.stringify(v) : String(v);
    }
    return row;
  });
  const fields = ["tracker", "tracker_slug", "kind", "timestamp", "ended_at", "value", "note", "tags", "fuel_volume", "fuel_unit_price", "fuel_odometer", "fuel_full_tank", "fuel_station", ...propKeys.map((k) => `prop.${k}`)];
  return Papa.unparse({ fields, data: rows.map((r) => fields.map((f) => r[f] ?? "")) });
}

export interface ImportResult {
  groupsCreated: number;
  trackersCreated: number;
  entriesCreated: number;
  duplicatesSkipped: number;
  errors: string[];
}

const importEntrySchema = z.object({
  trackerId: z.string().optional(),
  trackerSlug: z.string().optional(),
  timestamp: z.coerce.date(),
  endedAt: z.coerce.date().nullable().optional(),
  value: z.number().nullable().optional(),
  note: z.string().default(""),
  tags: z.array(z.string()).default([]),
  props: z.record(z.string(), z.unknown()).default({}),
  fuel: fuelSchema.nullable().optional(),
});

const backupSchema = z.object({
  format: z.literal("htracker"),
  version: z.number(),
  groups: z
    .array(z.object({ id: z.string(), name: z.string(), description: z.string().default(""), icon: z.string().default("folder"), color: z.string().default("#7c5cff"), fields: z.array(fieldDefSchema).default([]) }))
    .default([]),
  trackers: z
    .array(
      z.object({
        id: z.string(),
        name: z.string(),
        slug: z.string(),
        description: z.string().default(""),
        kind: z.enum(TRACKER_KINDS),
        icon: z.string().default("activity"),
        color: z.string().default("#7c5cff"),
        groupId: z.string().nullable().default(null),
        config: trackerConfigSchema.default({}),
        fields: z.array(fieldDefSchema).default([]),
        goal: goalSchema.nullable().default(null),
        pinned: z.boolean().default(false),
        archived: z.boolean().default(false),
      }),
    )
    .default([]),
  entries: z.array(importEntrySchema.extend({ trackerId: z.string() })).default([]),
});

type NewEntry = Omit<EntryDoc, "_id" | "createdAt" | "updatedAt">;

async function insertDeduped(userId: string, docs: NewEntry[], result: ImportResult) {
  if (docs.length === 0) return;
  const trackerIds = [...new Set(docs.map((d) => d.trackerId.toString()))].map((id) => new ObjectId(id));
  const existing = await Entry.find({ userId, trackerId: { $in: trackerIds } }, { trackerId: 1, timestamp: 1, value: 1 }).lean<EntryDoc[]>();
  const keyOf = (d: { trackerId: ObjectId; timestamp: Date; value: number | null }) => `${d.trackerId.toString()}|${d.timestamp.getTime()}|${d.value ?? ""}`;
  const seen = new Set(existing.map(keyOf));
  const fresh = docs.filter((d) => {
    const k = keyOf(d);
    if (seen.has(k)) return false;
    seen.add(k);
    return true;
  });
  result.duplicatesSkipped += docs.length - fresh.length;
  for (let i = 0; i < fresh.length; i += 1000) {
    await Entry.insertMany(fresh.slice(i, i + 1000), { ordered: false });
  }
  result.entriesCreated += fresh.length;
}

function baseEntry(userId: string, trackerId: ObjectId, e: z.output<typeof importEntrySchema>): NewEntry {
  return {
    userId,
    trackerId,
    timestamp: e.timestamp,
    endedAt: e.endedAt ?? null,
    value: e.value ?? null,
    note: e.note,
    tags: e.tags,
    props: e.props,
    fuel: e.fuel ?? null,
    running: false,
    source: "import",
  };
}

export async function importJson(userId: string, raw: unknown): Promise<ImportResult> {
  const parsed = backupSchema.safeParse(raw);
  if (!parsed.success) throw new HttpError(422, "Not a valid HTracker backup file", z.flattenError(parsed.error));
  const data = parsed.data;
  const result: ImportResult = { groupsCreated: 0, trackersCreated: 0, entriesCreated: 0, duplicatesSkipped: 0, errors: [] };

  const groupMap = new Map<string, ObjectId>();
  const existingGroups = await Group.find({ userId }).lean<GroupDoc[]>();
  for (const g of data.groups) {
    const match = existingGroups.find((eg) => eg.name.toLowerCase() === g.name.toLowerCase());
    if (match !== undefined) {
      groupMap.set(g.id, match._id);
      continue;
    }
    const doc = await Group.create({ userId, name: g.name, description: g.description, icon: g.icon, color: g.color, fields: g.fields, order: existingGroups.length + result.groupsCreated });
    groupMap.set(g.id, doc._id);
    result.groupsCreated++;
  }

  const trackerMap = new Map<string, ObjectId>();
  for (const t of data.trackers) {
    const match = await Tracker.findOne({ userId, slug: t.slug }).lean<TrackerDoc>();
    if (match !== null) {
      trackerMap.set(t.id, match._id);
      continue;
    }
    const groupId = t.groupId === null ? null : (groupMap.get(t.groupId)?.toString() ?? null);
    const created = await createTracker(userId, { ...t, groupId });
    trackerMap.set(t.id, new ObjectId(created.id));
    result.trackersCreated++;
  }

  const docs: NewEntry[] = [];
  for (const e of data.entries) {
    const trackerId = trackerMap.get(e.trackerId);
    if (trackerId === undefined) {
      result.errors.push(`Entry at ${e.timestamp.toISOString()} references unknown tracker ${e.trackerId}`);
      continue;
    }
    docs.push(baseEntry(userId, trackerId, e));
  }
  await insertDeduped(userId, docs, result);
  return result;
}

const num = (v: string | undefined): number | null => {
  if (v === undefined || v.trim() === "") return null;
  const n = Number(v);
  return Number.isFinite(n) ? n : null;
};

export async function importCsv(userId: string, text: string, defaultTracker?: string): Promise<ImportResult> {
  const parsed = Papa.parse<Record<string, string>>(text.trim(), { header: true, skipEmptyLines: true, transformHeader: (h) => h.trim() });
  const result: ImportResult = { groupsCreated: 0, trackersCreated: 0, entriesCreated: 0, duplicatesSkipped: 0, errors: parsed.errors.slice(0, 20).map((e) => `Row ${e.row ?? "?"}: ${e.message}`) };
  const trackerCache = new Map<string, TrackerDoc>();

  async function trackerFor(row: Record<string, string>): Promise<TrackerDoc | null> {
    const ref = (row.tracker_slug || row.tracker || defaultTracker || "").trim();
    if (ref === "") return null;
    const cached = trackerCache.get(ref.toLowerCase());
    if (cached !== undefined) return cached;
    const escaped = ref.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    let doc = await Tracker.findOne({ userId, $or: [{ slug: ref.toLowerCase() }, { name: { $regex: `^${escaped}$`, $options: "i" } }] }).lean<TrackerDoc>();
    if (doc === null) {
      const kind: TrackerKind = TRACKER_KINDS.find((k) => k === row.kind?.trim()) ?? "number";
      const created = await createTracker(userId, {
        name: (row.tracker || ref).trim(),
        description: "Created by CSV import",
        kind,
        icon: KINDS[kind].icon,
        color: KINDS[kind].color,
        groupId: null,
        config: {},
        fields: [],
        goal: null,
        pinned: false,
        archived: false,
      });
      result.trackersCreated++;
      doc = await Tracker.findById(created.id).lean<TrackerDoc>();
    }
    if (doc !== null) trackerCache.set(ref.toLowerCase(), doc);
    return doc;
  }

  const docs: NewEntry[] = [];
  for (const [i, row] of parsed.data.entries()) {
    try {
      const tracker = await trackerFor(row);
      if (tracker === null) {
        result.errors.push(`Row ${i + 2}: missing tracker column`);
        continue;
      }
      const timestamp = new Date(row.timestamp ?? row.date ?? "");
      if (Number.isNaN(timestamp.getTime())) {
        result.errors.push(`Row ${i + 2}: invalid timestamp`);
        continue;
      }
      const props: Record<string, unknown> = {};
      for (const [k, v] of Object.entries(row)) if (k.startsWith("prop.") && v !== "") props[k.slice(5)] = v;
      const volume = num(row.fuel_volume);
      const kind = toKind(tracker.kind);
      let value = num(row.value);
      if (value === null && (kind === "occurrence" || kind === "event" || kind === "counter")) value = 1;
      const endedAt = row.ended_at !== undefined && row.ended_at !== "" ? new Date(row.ended_at) : null;
      if (value === null && endedAt !== null && (kind === "timer" || kind === "duration")) {
        value = Math.round((endedAt.getTime() - timestamp.getTime()) / 1000);
      }
      docs.push(
        baseEntry(userId, tracker._id, {
          timestamp,
          endedAt,
          value,
          note: row.note ?? "",
          tags: (row.tags ?? "").split("|").map((t) => t.trim()).filter((t) => t !== ""),
          props,
          fuel:
            volume === null
              ? null
              : { volume, unitPrice: num(row.fuel_unit_price), odometer: num(row.fuel_odometer), fullTank: row.fuel_full_tank !== "false", station: row.fuel_station || undefined },
        }),
      );
    } catch (error: unknown) {
      result.errors.push(`Row ${i + 2}: ${error instanceof Error ? error.message : "failed"}`);
    }
  }
  await insertDeduped(userId, docs, result);
  result.errors = result.errors.slice(0, 50);
  return result;
}
