import { readJson, requireObjectId, route } from "@/lib/server/http";
import { entryPatchSchema } from "@/lib/schemas";
import { deleteEntry, updateEntry } from "@/lib/server/services/entries";
import { getTrackerDoc } from "@/lib/server/services/trackers";

type P = { id: string; entryId: string };

export const PATCH = route<P>(async ({ req, params, principal }) => {
  const tracker = await getTrackerDoc(principal.userId, requireObjectId(params.id, "tracker"));
  return updateEntry(principal.userId, tracker, requireObjectId(params.entryId, "entry"), await readJson(req, entryPatchSchema));
});

export const DELETE = route<P>(async ({ params, principal }) => {
  await deleteEntry(principal.userId, requireObjectId(params.entryId, "entry"));
});
