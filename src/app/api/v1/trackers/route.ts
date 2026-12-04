import { created, readJson, route, searchParam, timezoneParam } from "@/lib/server/http";
import { objectId, trackerInputSchema } from "@/lib/schemas";
import { createTracker, listTrackers } from "@/lib/server/services/trackers";

export const GET = route(async ({ req, principal }) => {
  const group = searchParam(req, "groupId");
  return listTrackers(principal.userId, {
    archived: searchParam(req, "archived") === "1",
    groupId: group === null ? undefined : group === "none" ? null : objectId.parse(group),
    summary: searchParam(req, "summary") !== "0",
    tz: timezoneParam(req),
  });
});

export const POST = route(async ({ req, principal }) => created(await createTracker(principal.userId, await readJson(req, trackerInputSchema))));
