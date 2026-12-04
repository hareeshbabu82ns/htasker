import { route, timezoneParam } from "@/lib/server/http";
import { overviewStats } from "@/lib/server/services/stats";

export const GET = route(async ({ req, principal }) => overviewStats(principal.userId, timezoneParam(req)));
