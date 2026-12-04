import "server-only";
import type { z } from "zod";
import { ObjectId } from "mongodb";
import { Entry, Group, Tracker, type GroupDoc } from "@/models";
import type { groupInputSchema, groupPatchSchema } from "@/lib/schemas";
import type { GroupDTO } from "@/lib/types";
import { toGroupDTO } from "../serialize";
import { HttpError } from "../http";

export async function listGroups(userId: string): Promise<GroupDTO[]> {
  const [groups, counts] = await Promise.all([
    Group.find({ userId }).sort({ order: 1, createdAt: 1 }).lean<GroupDoc[]>(),
    Tracker.aggregate<{ _id: ObjectId | null; n: number }>([
      { $match: { userId, archived: false } },
      { $group: { _id: "$groupId", n: { $sum: 1 } } },
    ]),
  ]);
  const byId = new Map(counts.map((c) => [c._id?.toString() ?? "", c.n]));
  return groups.map((g) => toGroupDTO(g, byId.get(g._id.toString()) ?? 0));
}

export async function getGroup(userId: string, id: ObjectId): Promise<GroupDoc> {
  const doc = await Group.findOne({ _id: id, userId }).lean<GroupDoc>();
  if (doc === null) throw new HttpError(404, "Group not found");
  return doc;
}

export async function createGroup(userId: string, input: z.output<typeof groupInputSchema>): Promise<GroupDTO> {
  const order = input.order ?? (await Group.countDocuments({ userId }));
  const doc = await Group.create({ ...input, order, userId });
  return toGroupDTO(doc.toObject(), 0);
}

export async function updateGroup(userId: string, id: ObjectId, patch: z.output<typeof groupPatchSchema>): Promise<GroupDTO> {
  const doc = await Group.findOneAndUpdate({ _id: id, userId }, { $set: patch }, { new: true }).lean<GroupDoc>();
  if (doc === null) throw new HttpError(404, "Group not found");
  return toGroupDTO(doc);
}

/** Deletes a group. Trackers are kept (ungrouped) unless deleteTrackers is set. */
export async function deleteGroup(userId: string, id: ObjectId, deleteTrackers: boolean): Promise<void> {
  const res = await Group.deleteOne({ _id: id, userId });
  if (res.deletedCount === 0) throw new HttpError(404, "Group not found");
  if (deleteTrackers) {
    const ids = await Tracker.find({ userId, groupId: id }).distinct("_id");
    await Entry.deleteMany({ userId, trackerId: { $in: ids } });
    await Tracker.deleteMany({ userId, groupId: id });
  } else {
    await Tracker.updateMany({ userId, groupId: id }, { $set: { groupId: null } });
  }
}
