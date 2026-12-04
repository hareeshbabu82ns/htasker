import { readJson, requireObjectId, route, searchParam } from "@/lib/server/http";
import { groupPatchSchema } from "@/lib/schemas";
import { deleteGroup, getGroup, updateGroup } from "@/lib/server/services/groups";
import { toGroupDTO } from "@/lib/server/serialize";

type P = { id: string };

export const GET = route<P>(async ({ params, principal }) => toGroupDTO(await getGroup(principal.userId, requireObjectId(params.id))));

export const PATCH = route<P>(async ({ req, params, principal }) =>
  updateGroup(principal.userId, requireObjectId(params.id), await readJson(req, groupPatchSchema)),
);

export const DELETE = route<P>(async ({ req, params, principal }) => {
  await deleteGroup(principal.userId, requireObjectId(params.id), searchParam(req, "trackers") === "delete");
});
