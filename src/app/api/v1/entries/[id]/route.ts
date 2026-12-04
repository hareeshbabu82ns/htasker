import { readJson, requireObjectId, route } from "@/lib/server/http";
import { entryPatchSchema } from "@/lib/schemas";
import { deleteEntry, getEntry, updateEntry } from "@/lib/server/services/entries";
import { getTrackerDoc } from "@/lib/server/services/trackers";
import { toEntryDTO } from "@/lib/server/serialize";

type P = { id: string };

export const GET = route<P>(async ({ params, principal }) => toEntryDTO(await getEntry(principal.userId, requireObjectId(params.id, "entry"))));

export const PATCH = route<P>(async ({ req, params, principal }) => {
  const id = requireObjectId(params.id, "entry");
  const entry = await getEntry(principal.userId, id);
  const tracker = await getTrackerDoc(principal.userId, entry.trackerId);
  return updateEntry(principal.userId, tracker, id, await readJson(req, entryPatchSchema));
});

export const DELETE = route<P>(async ({ params, principal }) => {
  await deleteEntry(principal.userId, requireObjectId(params.id, "entry"));
});
