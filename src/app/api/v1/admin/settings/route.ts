import { readJson, route } from "@/lib/server/http";
import { settingsPatchSchema } from "@/lib/schemas";
import { getAppSettings, updateAppSettings } from "@/lib/server/settings";

export const GET = route(async () => getAppSettings(), { admin: true });

export const PATCH = route(async ({ req }) => updateAppSettings(await readJson(req, settingsPatchSchema)), { admin: true });
