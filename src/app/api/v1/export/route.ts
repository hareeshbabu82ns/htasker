import { ObjectId } from "mongodb";
import { route, searchParam } from "@/lib/server/http";
import { objectId } from "@/lib/schemas";
import { exportCsv, exportJson, type ExportFilter } from "@/lib/server/services/io";

function date(value: string | null): Date | undefined {
  if (value === null) return undefined;
  const d = new Date(value);
  return Number.isNaN(d.getTime()) ? undefined : d;
}

export const GET = route(async ({ req, principal }) => {
  const trackerId = searchParam(req, "trackerId");
  const filter: ExportFilter = {
    trackerId: trackerId === null ? undefined : new ObjectId(objectId.parse(trackerId)),
    from: date(searchParam(req, "from")),
    to: date(searchParam(req, "to")),
  };
  const stamp = new Date().toISOString().slice(0, 10);
  if (searchParam(req, "format") === "csv") {
    return new Response(await exportCsv(principal.userId, filter), {
      headers: { "content-type": "text/csv; charset=utf-8", "content-disposition": `attachment; filename="htracker-entries-${stamp}.csv"` },
    });
  }
  return new Response(JSON.stringify(await exportJson(principal.userId, filter), null, 2), {
    headers: { "content-type": "application/json", "content-disposition": `attachment; filename="htracker-backup-${stamp}.json"` },
  });
});
