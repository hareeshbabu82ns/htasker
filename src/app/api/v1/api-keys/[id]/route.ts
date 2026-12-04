import { ApiKey } from "@/models";
import { HttpError, requireObjectId, route } from "@/lib/server/http";

export const DELETE = route<{ id: string }>(
  async ({ params, principal }) => {
    const res = await ApiKey.deleteOne({ _id: requireObjectId(params.id, "key"), userId: principal.userId });
    if (res.deletedCount === 0) throw new HttpError(404, "API key not found");
  },
  { apiKey: false },
);
