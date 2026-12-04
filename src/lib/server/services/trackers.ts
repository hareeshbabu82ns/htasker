import "server-only";
import type { z } from "zod";
import { ObjectId } from "mongodb";
import { Entry, Group, Tracker, type EntryDoc, type TrackerDoc } from "@/models";
import type { trackerInputSchema, trackerPatchSchema } from "@/lib/schemas";
import type { TrackerDTO } from "@/lib/types";
import { KINDS } from "@/lib/kinds";
import { slugify } from "@/lib/format";
import { toTrackerDTO } from "../serialize";
import { HttpError } from "../http";
import { summarizeTrackers } from "./stats";

async function uniqueSlug(userId: string, name: string, exceptId?: ObjectId): Promise<string> {
  const base = slugify(name);
  const taken = new Set(
    (
      await Tracker.find(
        { userId, slug: { $regex: `^${base}(-\\d+)?$` }, ...(exceptId !== undefined ? { _id: { $ne: exceptId } } : {}) },
        { slug: 1 },
      ).lean<{ slug: string }[]>()
    ).map((t) => t.slug),
  );
  if (!taken.has(base)) return base;
  for (let i = 2; ; i++) if (!taken.has(`${base}-${i}`)) return `${base}-${i}`;
}

async function assertGroup(userId: string, groupId: string | null | undefined): Promise<ObjectId | null> {
  if (groupId === null || groupId === undefined) return null;
  const id = new ObjectId(groupId);
  if ((await Group.countDocuments({ _id: id, userId })) === 0) throw new HttpError(422, "Group not found");
  return id;
}

async function runningEntries(userId: string, trackerIds: ObjectId[]): Promise<Map<string, EntryDoc>> {
  const running = await Entry.find({ userId, running: true, trackerId: { $in: trackerIds } }).lean<EntryDoc[]>();
  return new Map(running.map((e) => [e.trackerId.toString(), e]));
}

export interface ListTrackersOptions {
  archived?: boolean;
  groupId?: string | null;
  summary?: boolean;
  tz: string;
}

export async function listTrackers(userId: string, opts: ListTrackersOptions): Promise<TrackerDTO[]> {
  const filter: Record<string, unknown> = { userId, archived: opts.archived ?? false };
  if (opts.groupId !== undefined) filter.groupId = opts.groupId === null ? null : new ObjectId(opts.groupId);
  const docs = await Tracker.find(filter).sort({ pinned: -1, order: 1, createdAt: 1 }).lean<TrackerDoc[]>();
  const ids = docs.map((d) => d._id);
  const [running, summaries] = await Promise.all([
    runningEntries(userId, ids),
    opts.summary === false ? Promise.resolve(null) : summarizeTrackers(userId, docs.map((d) => toTrackerDTO(d)), opts.tz),
  ]);
  return docs.map((d) => {
    const dto = toTrackerDTO(d, running.get(d._id.toString()) ?? null);
    const summary = summaries?.get(dto.id);
    return summary === undefined ? dto : { ...dto, summary };
  });
}

export async function getTrackerDoc(userId: string, id: ObjectId): Promise<TrackerDoc> {
  const doc = await Tracker.findOne({ _id: id, userId }).lean<TrackerDoc>();
  if (doc === null) throw new HttpError(404, "Tracker not found");
  return doc;
}

export async function getTracker(userId: string, id: ObjectId, tz: string): Promise<TrackerDTO> {
  const doc = await getTrackerDoc(userId, id);
  const running = await runningEntries(userId, [doc._id]);
  const dto = toTrackerDTO(doc, running.get(doc._id.toString()) ?? null);
  const summaries = await summarizeTrackers(userId, [dto], tz);
  return { ...dto, summary: summaries.get(dto.id) };
}

/** Resolve a tracker by id, slug or (case-insensitive) name. */
export async function resolveTrackerRef(userId: string, ref: string): Promise<TrackerDoc> {
  const or: Record<string, unknown>[] = [{ slug: ref.toLowerCase() }];
  if (ObjectId.isValid(ref) && ref.length === 24) or.push({ _id: new ObjectId(ref) });
  const byRef = await Tracker.findOne({ userId, $or: or }).lean<TrackerDoc>();
  if (byRef !== null) return byRef;
  const escaped = ref.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const byName = await Tracker.findOne({ userId, name: { $regex: `^${escaped}$`, $options: "i" } }).lean<TrackerDoc>();
  if (byName === null) throw new HttpError(404, `Tracker '${ref}' not found`);
  return byName;
}

export async function createTracker(userId: string, input: z.output<typeof trackerInputSchema>): Promise<TrackerDTO> {
  const groupId = await assertGroup(userId, input.groupId);
  const slug = await uniqueSlug(userId, input.name);
  const order = input.order ?? (await Tracker.countDocuments({ userId }));
  const config = { ...KINDS[input.kind].defaults, ...input.config };
  const doc = await Tracker.create({ ...input, config, groupId, slug, order, userId });
  return toTrackerDTO(doc.toObject());
}

export async function updateTracker(userId: string, id: ObjectId, patch: z.output<typeof trackerPatchSchema>): Promise<TrackerDTO> {
  const set: Record<string, unknown> = { ...patch };
  if (patch.groupId !== undefined) set.groupId = await assertGroup(userId, patch.groupId);
  if (patch.name !== undefined) set.slug = await uniqueSlug(userId, patch.name, id);
  const doc = await Tracker.findOneAndUpdate({ _id: id, userId }, { $set: set }, { new: true }).lean<TrackerDoc>();
  if (doc === null) throw new HttpError(404, "Tracker not found");
  const running = await runningEntries(userId, [doc._id]);
  return toTrackerDTO(doc, running.get(doc._id.toString()) ?? null);
}

export async function deleteTracker(userId: string, id: ObjectId): Promise<void> {
  const res = await Tracker.deleteOne({ _id: id, userId });
  if (res.deletedCount === 0) throw new HttpError(404, "Tracker not found");
  await Entry.deleteMany({ userId, trackerId: id });
}

export async function reorderTrackers(userId: string, ids: string[]): Promise<void> {
  await Tracker.bulkWrite(
    ids.filter((id) => ObjectId.isValid(id)).map((id, order) => ({
      updateOne: { filter: { _id: new ObjectId(id), userId }, update: { $set: { order } } },
    })),
  );
}
