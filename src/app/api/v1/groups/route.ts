import { created, readJson, route } from "@/lib/server/http";
import { groupInputSchema } from "@/lib/schemas";
import { createGroup, listGroups } from "@/lib/server/services/groups";

export const GET = route(async ({ principal }) => listGroups(principal.userId));

export const POST = route(async ({ req, principal }) => created(await createGroup(principal.userId, await readJson(req, groupInputSchema))));
