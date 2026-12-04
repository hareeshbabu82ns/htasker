import { created, intParam, readJson, requireObjectId, route, searchParam } from "@/lib/server/http";
import { entryInputSchema } from "@/lib/schemas";
import { createEntry, listEntries } from "@/lib/server/services/entries";
import { getTrackerDoc } from "@/lib/server/services/trackers";

type P = { id: string };

function dateParam(value: string | null): Date | undefined {
  if (value === null) return undefined;
  const d = new Date(value);
  return Number.isNaN(d.getTime()) ? undefined : d;
}

export const GET = route<P>(async ({ req, params, principal }) => {
  const tracker = await getTrackerDoc(principal.userId, requireObjectId(params.id, "tracker"));
  return listEntries(principal.userId, {
    trackerId: tracker._id,
    page: intParam(req, "page", 1, 1, 100_000),
    limit: intParam(req, "limit", 25, 1, 200),
    from: dateParam(searchParam(req, "from")),
    to: dateParam(searchParam(req, "to")),
    q: searchParam(req, "q") ?? undefined,
  });
});

export const POST = route<P>(async ({ req, params, principal }) => {
  const tracker = await getTrackerDoc(principal.userId, requireObjectId(params.id, "tracker"));
  const input = await readJson(req, entryInputSchema);
  return created(await createEntry(principal.userId, tracker, input, principal.via === "apiKey" ? "api" : "app"));
});
