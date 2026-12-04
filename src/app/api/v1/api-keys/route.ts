import { ApiKey, type ApiKeyDoc } from "@/models";
import { created, readJson, route } from "@/lib/server/http";
import { apiKeyInputSchema } from "@/lib/schemas";
import { createApiKey, toApiKeyDTO } from "@/lib/server/services/api-keys";

export const GET = route(
  async ({ principal }) => (await ApiKey.find({ userId: principal.userId }).sort({ createdAt: -1 }).lean<ApiKeyDoc[]>()).map(toApiKeyDTO),
  { apiKey: false },
);

export const POST = route(async ({ req, principal }) => created(await createApiKey(principal.userId, await readJson(req, apiKeyInputSchema))), {
  apiKey: false,
});
