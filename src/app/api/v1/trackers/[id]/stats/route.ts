import { requireObjectId, route, searchParam, timezoneParam } from "@/lib/server/http";
import { getTracker } from "@/lib/server/services/trackers";
import { trackerStats, type StatsRange } from "@/lib/server/services/stats";

type P = { id: string };
const RANGES: StatsRange[] = ["7d", "30d", "90d", "1y", "all"];

export const GET = route<P>(async ({ req, params, principal }) => {
  const tz = timezoneParam(req);
  const tracker = await getTracker(principal.userId, requireObjectId(params.id, "tracker"), tz);
  const raw = searchParam(req, "range");
  const range = RANGES.find((r) => r === raw) ?? "30d";
  return trackerStats(principal.userId, tracker, range, tz);
});
