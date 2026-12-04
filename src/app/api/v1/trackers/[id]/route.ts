import { readJson, requireObjectId, route, timezoneParam } from "@/lib/server/http";
import { trackerPatchSchema } from "@/lib/schemas";
import { deleteTracker, getTracker, updateTracker } from "@/lib/server/services/trackers";

type P = { id: string };

export const GET = route<P>(async ({ req, params, principal }) => getTracker(principal.userId, requireObjectId(params.id, "tracker"), timezoneParam(req)));

export const PATCH = route<P>(async ({ req, params, principal }) =>
  updateTracker(principal.userId, requireObjectId(params.id, "tracker"), await readJson(req, trackerPatchSchema)),
);

export const DELETE = route<P>(async ({ params, principal }) => {
  await deleteTracker(principal.userId, requireObjectId(params.id, "tracker"));
});
