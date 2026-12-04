import "server-only";
import { ObjectId } from "mongodb";
import { Entry, Tracker, type EntryDoc } from "@/models";
import type { FuelStats, OverviewStats, SeriesPoint, TrackerDTO, TrackerKind, TrackerStats, TrackerSummary } from "@/lib/types";
import { aggregationFor } from "@/lib/kinds";
import { addDays, dayKey, dayRange, monthStart, weekStart } from "@/lib/dates";
import { computeFuel, pick, streakFrom, type Bucket } from "@/lib/calc";
import { toKind } from "../serialize";

const bucketGroup = {
  sum: { $sum: { $ifNull: ["$value", 0] } },
  count: { $sum: 1 },
  max: { $max: "$value" },
  min: { $min: "$value" },
  last: { $last: "$value" },
};

export async function summarizeTrackers(userId: string, trackers: TrackerDTO[], tz: string): Promise<Map<string, TrackerSummary>> {
  const result = new Map<string, TrackerSummary>();
  if (trackers.length === 0) return result;
  const ids = trackers.map((t) => new ObjectId(t.id));
  const since = new Date(Date.now() - 400 * 86_400_000);
  const [daily, totals] = await Promise.all([
    Entry.aggregate<{ _id: { t: ObjectId; d: string } } & Bucket>([
      { $match: { userId, trackerId: { $in: ids }, running: false, timestamp: { $gte: since } } },
      { $sort: { timestamp: 1 } },
      {
        $group: {
          _id: { t: "$trackerId", d: { $dateToString: { date: "$timestamp", format: "%Y-%m-%d", timezone: tz } } },
          ...bucketGroup,
        },
      },
    ]),
    Entry.aggregate<{ _id: ObjectId; lastAt: Date } & Bucket>([
      { $match: { userId, trackerId: { $in: ids }, running: false } },
      { $sort: { timestamp: 1 } },
      { $group: { _id: "$trackerId", lastAt: { $last: "$timestamp" }, ...bucketGroup } },
    ]),
  ]);

  const today = dayKey(new Date(), tz);
  const wk = weekStart(today);
  const mo = monthStart(today);
  const sparkDays = dayRange(addDays(today, -13), today);

  for (const tracker of trackers) {
    const aggregation = aggregationFor(tracker.kind, tracker.config);
    const days = daily
      .filter((d) => d._id.t.toString() === tracker.id)
      .map((d) => ({ key: d._id.d, ...d }))
      .sort((a, b) => a.key.localeCompare(b.key));
    const byKey = new Map(days.map((d) => [d.key, d]));
    const total = totals.find((t) => t._id.toString() === tracker.id);
    const within = (from: string) => days.filter((d) => d.key >= from && d.key <= today);
    const periodValue = { day: pick(within(today), aggregation), week: pick(within(wk), aggregation), month: pick(within(mo), aggregation) };
    let carry = 0;
    const sparkline = sparkDays.map((k) => {
      const b = byKey.get(k);
      if (b === undefined) return aggregation === "last" ? carry : 0;
      carry = pick([b], aggregation);
      return carry;
    });
    const goal = tracker.goal;
    result.set(tracker.id, {
      total: total === undefined ? 0 : pick([total], aggregation),
      count: total?.count ?? 0,
      today: periodValue.day,
      week: periodValue.week,
      month: periodValue.month,
      lastEntryAt: total?.lastAt?.toISOString() ?? null,
      streak: streakFrom(new Set(days.map((d) => d.key)), today),
      goalProgress: goal === null ? null : periodValue[goal.period] / goal.target,
      sparkline,
    });
  }
  return result;
}

export type StatsRange = "7d" | "30d" | "90d" | "1y" | "all";
const RANGE_DAYS: Record<Exclude<StatsRange, "all">, number> = { "7d": 7, "30d": 30, "90d": 90, "1y": 365 };

function bucketKeys(bucket: "day" | "week" | "month", fromKey: string, toKey: string): string[] {
  if (bucket === "day") return dayRange(fromKey, toKey);
  const keys: string[] = [];
  if (bucket === "week") {
    for (let k = weekStart(fromKey); k <= toKey; k = addDays(k, 7)) keys.push(k);
    return keys;
  }
  let y = Number(fromKey.slice(0, 4));
  let m = Number(fromKey.slice(5, 7));
  for (;;) {
    const k = `${y}-${String(m).padStart(2, "0")}-01`;
    if (k > toKey) break;
    keys.push(k);
    m++;
    if (m > 12) {
      m = 1;
      y++;
    }
  }
  return keys;
}

export async function trackerStats(userId: string, tracker: TrackerDTO, range: StatsRange, tz: string): Promise<TrackerStats> {
  const trackerId = new ObjectId(tracker.id);
  const aggregation = aggregationFor(tracker.kind, tracker.config);
  const today = dayKey(new Date(), tz);
  const base = { userId, trackerId, running: false };

  let fromKey: string;
  if (range === "all") {
    const first = await Entry.findOne(base, { timestamp: 1 }).sort({ timestamp: 1 }).lean<{ timestamp: Date }>();
    fromKey = first === null ? addDays(today, -29) : dayKey(first.timestamp, tz);
  } else {
    fromKey = addDays(today, -(RANGE_DAYS[range] - 1));
  }
  const spanDays = dayRange(fromKey, today).length;
  const bucket: "day" | "week" | "month" = spanDays <= 92 ? "day" : spanDays <= 400 ? "week" : "month";
  // Lower bound in UTC with a day of slack; exact filtering happens on tz-aware keys.
  const fromDate = new Date(`${addDays(fromKey, -1)}T00:00:00Z`);
  const heatFrom = addDays(today, -364);
  const heatDate = new Date(`${addDays(heatFrom, -1)}T00:00:00Z`);

  const [seriesRaw, heatRaw, weekdayRaw, hourRaw, overall] = await Promise.all([
    Entry.aggregate<{ _id: string } & Bucket>([
      { $match: { ...base, timestamp: { $gte: fromDate } } },
      { $sort: { timestamp: 1 } },
      {
        $group: {
          _id: {
            $dateToString: {
              date: { $dateTrunc: { date: "$timestamp", unit: bucket, timezone: tz, startOfWeek: "monday" } },
              format: "%Y-%m-%d",
              timezone: tz,
            },
          },
          ...bucketGroup,
        },
      },
    ]),
    Entry.aggregate<{ _id: string } & Bucket>([
      { $match: { ...base, timestamp: { $gte: heatDate } } },
      { $sort: { timestamp: 1 } },
      { $group: { _id: { $dateToString: { date: "$timestamp", format: "%Y-%m-%d", timezone: tz } }, ...bucketGroup } },
    ]),
    Entry.aggregate<{ _id: number } & Bucket>([
      { $match: { ...base, timestamp: { $gte: fromDate } } },
      { $sort: { timestamp: 1 } },
      { $group: { _id: { $isoDayOfWeek: { date: "$timestamp", timezone: tz } }, ...bucketGroup } },
    ]),
    Entry.aggregate<{ _id: number } & Bucket>([
      { $match: { ...base, timestamp: { $gte: fromDate } } },
      { $sort: { timestamp: 1 } },
      { $group: { _id: { $hour: { date: "$timestamp", timezone: tz } }, ...bucketGroup } },
    ]),
    Entry.aggregate<{ _id: null } & Bucket>([
      { $match: { ...base, timestamp: { $gte: fromDate } } },
      { $sort: { timestamp: 1 } },
      { $group: { _id: null, ...bucketGroup } },
    ]),
  ]);

  const seriesMap = new Map(seriesRaw.map((s) => [s._id, s]));
  const series: SeriesPoint[] = bucketKeys(bucket, fromKey, today).map((k) => {
    const b = seriesMap.get(k);
    const additive = aggregation === "sum" || aggregation === "count";
    return { date: k, value: b === undefined ? (additive ? 0 : null) : pick([b], aggregation), count: b?.count ?? 0 };
  });
  const heatMap = new Map(heatRaw.map((h) => [h._id, h]));
  const heatmap = dayRange(heatFrom, today).map((k) => {
    const b = heatMap.get(k);
    return { date: k, value: b === undefined ? 0 : pick([b], aggregation), count: b?.count ?? 0 };
  });
  const byWeekday = [1, 2, 3, 4, 5, 6, 7].map((weekday) => {
    const b = weekdayRaw.find((w) => w._id === weekday);
    return { weekday, value: b === undefined ? 0 : pick([b], aggregation === "last" ? "avg" : aggregation), count: b?.count ?? 0 };
  });
  const byHour = Array.from({ length: 24 }, (_, hour) => {
    const b = hourRaw.find((h) => h._id === hour);
    return { hour, value: b === undefined ? 0 : pick([b], aggregation === "last" ? "avg" : aggregation), count: b?.count ?? 0 };
  });
  const all = overall[0];
  const [summary] = (await summarizeTrackers(userId, [tracker], tz)).values();
  const fuel = tracker.kind === "fuel" ? await fuelStats(userId, trackerId, fromDate, tz) : null;

  return {
    summary: summary ?? { total: 0, count: 0, today: 0, week: 0, month: 0, lastEntryAt: null, streak: 0, goalProgress: null, sparkline: [] },
    series,
    bucket,
    heatmap,
    byWeekday,
    byHour,
    avgPerEntry: all === undefined || all.count === 0 ? 0 : all.sum / all.count,
    min: all?.min ?? null,
    max: all?.max ?? null,
    fuel,
  };
}

async function fuelStats(userId: string, trackerId: ObjectId, from: Date, tz: string): Promise<FuelStats> {
  const entries = await Entry.find({ userId, trackerId, running: false, timestamp: { $gte: from } }, { timestamp: 1, value: 1, fuel: 1 })
    .sort({ timestamp: 1 })
    .lean<EntryDoc[]>();
  return computeFuel(entries, tz);
}

export async function overviewStats(userId: string, tz: string): Promise<OverviewStats> {
  const today = dayKey(new Date(), tz);
  const heatFrom = addDays(today, -364);
  const since = new Date(`${addDays(heatFrom, -1)}T00:00:00Z`);
  const monthAgo = new Date(Date.now() - 30 * 86_400_000);
  const [trackers, entriesTotal, activeTimers, daily, top] = await Promise.all([
    Tracker.find({ userId, archived: false }, { kind: 1, name: 1, color: 1, icon: 1 }).lean<{ _id: ObjectId; kind: string; name: string; color: string; icon: string }[]>(),
    Entry.countDocuments({ userId, running: false }),
    Entry.countDocuments({ userId, running: true }),
    Entry.aggregate<{ _id: string; count: number }>([
      { $match: { userId, running: false, timestamp: { $gte: since } } },
      { $group: { _id: { $dateToString: { date: "$timestamp", format: "%Y-%m-%d", timezone: tz } }, count: { $sum: 1 } } },
    ]),
    Entry.aggregate<{ _id: ObjectId; count: number }>([
      { $match: { userId, running: false, timestamp: { $gte: monthAgo } } },
      { $group: { _id: "$trackerId", count: { $sum: 1 } } },
      { $sort: { count: -1 } },
      { $limit: 6 },
    ]),
  ]);
  const counts = new Map(daily.map((d) => [d._id, d.count]));
  const heatmap = dayRange(heatFrom, today).map((date) => ({ date, value: counts.get(date) ?? 0, count: counts.get(date) ?? 0 }));
  const wk = weekStart(today);
  const kindCounts = new Map<TrackerKind, number>();
  for (const t of trackers) kindCounts.set(toKind(t.kind), (kindCounts.get(toKind(t.kind)) ?? 0) + 1);
  const trackerById = new Map(trackers.map((t) => [t._id.toString(), t]));
  return {
    trackers: trackers.length,
    entriesToday: counts.get(today) ?? 0,
    entriesWeek: heatmap.filter((h) => h.date >= wk).reduce((a, h) => a + h.count, 0),
    entriesTotal,
    activeTimers,
    activity: heatmap.slice(-30).map((h) => ({ date: h.date, value: h.count, count: h.count })),
    heatmap,
    byKind: [...kindCounts.entries()].map(([kind, count]) => ({ kind, count })),
    topTrackers: top.flatMap((t) => {
      const tr = trackerById.get(t._id.toString());
      return tr === undefined ? [] : [{ id: tr._id.toString(), name: tr.name, color: tr.color, icon: tr.icon, count: t.count }];
    }),
  };
}
