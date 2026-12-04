import type { Aggregation, FuelStats } from "./types";
import { addDays, dayKey } from "./dates";

export interface Bucket {
  sum: number;
  count: number;
  max: number | null;
  min: number | null;
  last: number | null;
}

export function pick(buckets: Bucket[], aggregation: Aggregation): number {
  if (buckets.length === 0) return 0;
  const sum = buckets.reduce((a, b) => a + b.sum, 0);
  const count = buckets.reduce((a, b) => a + b.count, 0);
  switch (aggregation) {
    case "sum":
      return sum;
    case "count":
      return count;
    case "avg":
      return count === 0 ? 0 : sum / count;
    case "last":
      return buckets[buckets.length - 1]?.last ?? 0;
    case "max":
      return Math.max(...buckets.map((b) => b.max ?? Number.NEGATIVE_INFINITY));
    case "min":
      return Math.min(...buckets.map((b) => b.min ?? Number.POSITIVE_INFINITY));
  }
}

export function streakFrom(keys: Set<string>, today: string): number {
  let cursor = keys.has(today) ? today : addDays(today, -1);
  let streak = 0;
  while (keys.has(cursor)) {
    streak++;
    cursor = addDays(cursor, -1);
  }
  return streak;
}


export interface FuelEntry {
  timestamp: Date;
  value: number | null;
  fuel: { volume: number; unitPrice: number | null; odometer: number | null; fullTank: boolean } | null;
}

export function computeFuel(entries: FuelEntry[], tz: string): FuelStats {
  const fills = entries.filter((e) => e.fuel !== null && e.fuel !== undefined);
  let totalVolume = 0;
  let totalCost = 0;
  let pricedVolume = 0;
  for (const f of fills) {
    totalVolume += f.fuel?.volume ?? 0;
    if (f.value !== null) {
      totalCost += f.value;
      pricedVolume += f.fuel?.volume ?? 0;
    }
  }
  // Full-to-full method: efficiency between consecutive full tanks with odometer readings.
  const efficiencySeries: { date: string; value: number }[] = [];
  let anchorOdo: number | null = null;
  let volumeSince = 0;
  let costSince = 0;
  let distance = 0;
  let measuredVolume = 0;
  let measuredCost = 0;
  for (const f of fills) {
    const fuel = f.fuel;
    if (fuel === null || fuel === undefined) continue;
    if (anchorOdo !== null) {
      volumeSince += fuel.volume;
      costSince += f.value ?? 0;
    }
    if (fuel.fullTank && fuel.odometer !== null) {
      if (anchorOdo !== null && fuel.odometer > anchorOdo && volumeSince > 0) {
        const d = fuel.odometer - anchorOdo;
        distance += d;
        measuredVolume += volumeSince;
        measuredCost += costSince;
        efficiencySeries.push({ date: dayKey(f.timestamp, tz), value: Math.round((d / volumeSince) * 100) / 100 });
      }
      anchorOdo = fuel.odometer;
      volumeSince = 0;
      costSince = 0;
    }
  }
  return {
    totalVolume,
    totalCost,
    distance,
    efficiency: measuredVolume > 0 ? distance / measuredVolume : null,
    costPerDistance: distance > 0 && measuredCost > 0 ? measuredCost / distance : null,
    avgUnitPrice: pricedVolume > 0 ? totalCost / pricedVolume : null,
    efficiencySeries,
  };
}

