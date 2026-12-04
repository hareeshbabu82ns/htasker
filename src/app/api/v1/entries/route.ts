import { z } from "zod";
import { created, intParam, readJson, route, searchParam } from "@/lib/server/http";
import { externalEntrySchema, objectId } from "@/lib/schemas";
import { createEntry, listEntries } from "@/lib/server/services/entries";
import { resolveTrackerRef } from "@/lib/server/services/trackers";
import { ObjectId } from "mongodb";

export const GET = route(async ({ req, principal }) => {
  const trackerId = searchParam(req, "trackerId");
  return listEntries(principal.userId, {
    trackerId: trackerId === null ? undefined : new ObjectId(objectId.parse(trackerId)),
    page: intParam(req, "page", 1, 1, 100_000),
    limit: intParam(req, "limit", 25, 1, 200),
    q: searchParam(req, "q") ?? undefined,
  });
});

/**
 * Push one entry or a batch (array, max 500) targeting trackers by id, slug or name.
 * Designed for other apps using API keys.
 */
export const POST = route(async ({ req, principal }) => {
  const body = await readJson(req, z.union([externalEntrySchema, z.array(externalEntrySchema).min(1).max(500)]));
  const items = Array.isArray(body) ? body : [body];
  const source = principal.via === "apiKey" ? "api" : "app";
  const results = [];
  for (const { tracker: ref, ...input } of items) {
    const tracker = await resolveTrackerRef(principal.userId, ref);
    results.push(await createEntry(principal.userId, tracker, input, source));
  }
  return created(Array.isArray(body) ? { items: results, count: results.length } : results[0]);
});
