import { z } from "zod";
import { readJson, route } from "@/lib/server/http";
import { importCsv, importJson } from "@/lib/server/services/io";

const MAX = 20 * 1024 * 1024;

const bodySchema = z.discriminatedUnion("format", [
  z.object({ format: z.literal("json"), data: z.unknown() }),
  z.object({ format: z.literal("csv"), data: z.string().max(MAX), tracker: z.string().optional() }),
]);

export const POST = route(async ({ req, principal }) => {
  const body = await readJson(req, bodySchema);
  if (body.format === "csv") return importCsv(principal.userId, body.data, body.tracker);
  const data: unknown = typeof body.data === "string" ? JSON.parse(body.data) : body.data;
  return importJson(principal.userId, data);
});
