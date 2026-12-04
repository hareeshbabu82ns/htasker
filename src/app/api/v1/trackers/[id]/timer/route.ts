import { z } from "zod";
import { readJson, requireObjectId, route } from "@/lib/server/http";
import { startTimer, stopTimer } from "@/lib/server/services/entries";
import { getTrackerDoc } from "@/lib/server/services/trackers";

type P = { id: string };

export const POST = route<P>(async ({ req, params, principal }) => {
  const tracker = await getTrackerDoc(principal.userId, requireObjectId(params.id, "tracker"));
  const body = await readJson(req, z.object({ action: z.enum(["start", "stop", "toggle"]).default("toggle"), note: z.string().max(5000).optional() }));
  if (body.action === "start") return startTimer(principal.userId, tracker, body.note);
  if (body.action === "stop") return stopTimer(principal.userId, tracker, body.note);
  try {
    return await stopTimer(principal.userId, tracker, body.note);
  } catch {
    return startTimer(principal.userId, tracker, body.note);
  }
});
