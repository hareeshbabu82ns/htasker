import "server-only";
import type { z } from "zod";
import { ObjectId } from "mongodb";
import { Entry, Group, type EntryDoc, type GroupDoc, type TrackerDoc } from "@/models";
import type { entryInputSchema, entryPatchSchema } from "@/lib/schemas";
import type { EntryDTO, FieldDef, Paged, TrackerDTO } from "@/lib/types";
import { toEntryDTO, toGroupDTO, toTrackerDTO } from "../serialize";
import { HttpError } from "../http";

type EntryInput = z.output<typeof entryInputSchema>;
type EntryPatch = z.output<typeof entryPatchSchema>;

export async function fieldsForTracker(tracker: TrackerDoc): Promise<FieldDef[]> {
  const own = toTrackerDTO(tracker).fields;
  if (tracker.groupId === null) return own;
  const group = await Group.findById(tracker.groupId).lean<GroupDoc>();
  if (group === null) return own;
  const groupFields = toGroupDTO(group).fields;
  const ownKeys = new Set(own.map((f) => f.key));
  return [...groupFields.filter((f) => !ownKeys.has(f.key)), ...own];
}

function coerceProp(field: FieldDef, raw: unknown): unknown {
  if (raw === null || raw === undefined || raw === "") return undefined;
  switch (field.type) {
    case "number":
    case "rating": {
      const n = typeof raw === "number" ? raw : Number(raw);
      if (!Number.isFinite(n)) throw new HttpError(422, `${field.label} must be a number`);
      return n;
    }
    case "boolean":
      return raw === true || raw === "true" || raw === 1 || raw === "1" || raw === "yes";
    case "multiselect": {
      const list = Array.isArray(raw) ? raw.map(String) : String(raw).split(/[|,]/).map((s) => s.trim());
      return list.filter((s) => s !== "");
    }
    case "date": {
      const d = new Date(String(raw));
      if (Number.isNaN(d.getTime())) throw new HttpError(422, `${field.label} must be a date`);
      return d.toISOString();
    }
    default:
      return String(raw);
  }
}

export function normalizeProps(fields: FieldDef[], props: Record<string, unknown>): Record<string, unknown> {
  const out: Record<string, unknown> = {};
  const defined = new Map(fields.map((f) => [f.key, f]));
  for (const [key, raw] of Object.entries(props)) {
    const field = defined.get(key);
    const value = field === undefined ? raw : coerceProp(field, raw);
    if (value !== undefined && value !== null) out[key] = value;
  }
  for (const field of fields) {
    if (field.required === true && out[field.key] === undefined) throw new HttpError(422, `${field.label} is required`);
  }
  return out;
}

/** Apply per-kind rules so every stored entry has a meaningful value. */
function applyKindRules(tracker: TrackerDTO, entry: Partial<EntryDoc>): Partial<EntryDoc> {
  const e = { ...entry };
  const ts = e.timestamp ?? new Date();
  e.timestamp = ts;
  switch (tracker.kind) {
    case "timer":
    case "duration": {
      if ((e.value === null || e.value === undefined) && e.endedAt instanceof Date) {
        e.value = Math.round((e.endedAt.getTime() - ts.getTime()) / 1000);
      }
      if (e.value === null || e.value === undefined || e.value <= 0) throw new HttpError(422, "Duration (seconds) must be positive");
      e.endedAt ??= new Date(ts.getTime() + e.value * 1000);
      break;
    }
    case "counter":
      e.value ??= tracker.config.step ?? 1;
      break;
    case "occurrence":
    case "event":
      e.value ??= 1;
      break;
    case "rating": {
      const max = tracker.config.ratingMax ?? 5;
      if (e.value === null || e.value === undefined || e.value < 0 || e.value > max) {
        throw new HttpError(422, `Rating must be between 0 and ${max}`);
      }
      break;
    }
    case "fuel": {
      const fuel = e.fuel;
      if (fuel === null || fuel === undefined) throw new HttpError(422, "Fuel details are required");
      if (e.value === null || e.value === undefined) {
        e.value = fuel.unitPrice === null ? null : Math.round(fuel.volume * fuel.unitPrice * 100) / 100;
      } else if (fuel.unitPrice === null && fuel.volume > 0) {
        e.fuel = { ...fuel, unitPrice: Math.round((e.value / fuel.volume) * 1000) / 1000 };
      }
      break;
    }
    case "amount":
    case "number":
      if (e.value === null || e.value === undefined) throw new HttpError(422, "A value is required");
      break;
  }
  return e;
}

export async function createEntry(
  userId: string,
  trackerDoc: TrackerDoc,
  input: EntryInput,
  source: EntryDoc["source"] = "app",
): Promise<EntryDTO> {
  const tracker = toTrackerDTO(trackerDoc);
  const fields = await fieldsForTracker(trackerDoc);
  const data = applyKindRules(tracker, {
    timestamp: input.timestamp,
    endedAt: input.endedAt ?? null,
    value: input.value ?? null,
    note: input.note,
    tags: input.tags,
    props: normalizeProps(fields, input.props),
    fuel: input.fuel ?? null,
  });
  const doc = await Entry.create({ ...data, userId, trackerId: trackerDoc._id, running: false, source });
  return toEntryDTO(doc.toObject());
}

export async function updateEntry(userId: string, trackerDoc: TrackerDoc, id: ObjectId, patch: EntryPatch): Promise<EntryDTO> {
  const existing = await Entry.findOne({ _id: id, userId, trackerId: trackerDoc._id }).lean<EntryDoc>();
  if (existing === null) throw new HttpError(404, "Entry not found");
  const tracker = toTrackerDTO(trackerDoc);
  const fields = await fieldsForTracker(trackerDoc);
  const merged: Partial<EntryDoc> = {
    timestamp: patch.timestamp ?? existing.timestamp,
    endedAt: patch.endedAt === undefined ? existing.endedAt : patch.endedAt,
    value: patch.value === undefined ? existing.value : patch.value,
    note: patch.note ?? existing.note,
    tags: patch.tags ?? existing.tags,
    props: patch.props === undefined ? existing.props : normalizeProps(fields, patch.props),
    fuel: patch.fuel === undefined ? existing.fuel : patch.fuel,
  };
  // Re-derive timer values when the time window changed.
  if ((tracker.kind === "timer" || tracker.kind === "duration") && patch.value === undefined && (patch.timestamp !== undefined || patch.endedAt !== undefined)) {
    merged.value = null;
  }
  const data = existing.running ? merged : applyKindRules(tracker, merged);
  const doc = await Entry.findOneAndUpdate({ _id: id, userId }, { $set: data }, { new: true }).lean<EntryDoc>();
  if (doc === null) throw new HttpError(404, "Entry not found");
  return toEntryDTO(doc);
}

export async function deleteEntry(userId: string, id: ObjectId): Promise<void> {
  const res = await Entry.deleteOne({ _id: id, userId });
  if (res.deletedCount === 0) throw new HttpError(404, "Entry not found");
}

export async function getEntry(userId: string, id: ObjectId): Promise<EntryDoc> {
  const doc = await Entry.findOne({ _id: id, userId }).lean<EntryDoc>();
  if (doc === null) throw new HttpError(404, "Entry not found");
  return doc;
}

export interface ListEntriesOptions {
  trackerId?: ObjectId;
  page: number;
  limit: number;
  from?: Date;
  to?: Date;
  q?: string;
}

export async function listEntries(userId: string, opts: ListEntriesOptions): Promise<Paged<EntryDTO>> {
  const filter: Record<string, unknown> = { userId };
  if (opts.trackerId !== undefined) filter.trackerId = opts.trackerId;
  if (opts.from !== undefined || opts.to !== undefined) {
    filter.timestamp = {
      ...(opts.from !== undefined ? { $gte: opts.from } : {}),
      ...(opts.to !== undefined ? { $lte: opts.to } : {}),
    };
  }
  if (opts.q !== undefined) {
    const rx = { $regex: opts.q.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), $options: "i" };
    filter.$or = [{ note: rx }, { tags: rx }];
  }
  const [docs, total] = await Promise.all([
    Entry.find(filter)
      .sort({ running: -1, timestamp: -1 })
      .skip((opts.page - 1) * opts.limit)
      .limit(opts.limit)
      .lean<EntryDoc[]>(),
    Entry.countDocuments(filter),
  ]);
  return { items: docs.map(toEntryDTO), total, page: opts.page, limit: opts.limit };
}

export async function startTimer(userId: string, trackerDoc: TrackerDoc, note = ""): Promise<EntryDTO> {
  if (trackerDoc.kind !== "timer") throw new HttpError(422, "Only timer trackers can be started");
  const existing = await Entry.findOne({ userId, trackerId: trackerDoc._id, running: true }).lean<EntryDoc>();
  if (existing !== null) return toEntryDTO(existing);
  const doc = await Entry.create({
    userId,
    trackerId: trackerDoc._id,
    timestamp: new Date(),
    running: true,
    value: null,
    note,
    source: "app",
  });
  return toEntryDTO(doc.toObject());
}

export async function stopTimer(userId: string, trackerDoc: TrackerDoc, note?: string): Promise<EntryDTO> {
  const running = await Entry.findOne({ userId, trackerId: trackerDoc._id, running: true }).lean<EntryDoc>();
  if (running === null) throw new HttpError(409, "Timer is not running");
  const endedAt = new Date();
  const value = Math.max(1, Math.round((endedAt.getTime() - running.timestamp.getTime()) / 1000));
  const set: Record<string, unknown> = { endedAt, value, running: false };
  if (note !== undefined) set.note = note;
  const doc = await Entry.findOneAndUpdate({ _id: running._id }, { $set: set }, { new: true }).lean<EntryDoc>();
  if (doc === null) throw new HttpError(404, "Entry not found");
  return toEntryDTO(doc);
}

export function trackerObjectId(id: string): ObjectId {
  return new ObjectId(id);
}
