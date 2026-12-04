import { z } from "zod";
import { readJson, route } from "@/lib/server/http";
import { reorderTrackers } from "@/lib/server/services/trackers";

export const POST = route(async ({ req, principal }) => {
  const { ids } = await readJson(req, z.object({ ids: z.array(z.string()).max(1000) }));
  await reorderTrackers(principal.userId, ids);
});
