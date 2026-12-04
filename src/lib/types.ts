// Client-safe shared types (DTOs returned by the API).

export const TRACKER_KINDS = [
  "timer",
  "duration",
  "counter",
  "amount",
  "number",
  "occurrence",
  "event",
  "rating",
  "fuel",
] as const;
export type TrackerKind = (typeof TRACKER_KINDS)[number];

export const FIELD_TYPES = ["text", "longtext", "number", "select", "multiselect", "boolean", "date", "rating", "url"] as const;
export type FieldType = (typeof FIELD_TYPES)[number];

export const AGGREGATIONS = ["sum", "avg", "last", "max", "min", "count"] as const;
export type Aggregation = (typeof AGGREGATIONS)[number];

export const GOAL_PERIODS = ["day", "week", "month"] as const;
export type GoalPeriod = (typeof GOAL_PERIODS)[number];

export interface FieldDef {
  key: string;
  label: string;
  type: FieldType;
  options?: string[];
  unit?: string;
  required?: boolean;
}

export interface TrackerConfig {
  unit?: string;
  currency?: string;
  decimals?: number;
  step?: number;
  ratingMax?: number;
  distanceUnit?: "km" | "mi";
  volumeUnit?: "L" | "gal";
  aggregation?: Aggregation;
}

export interface Goal {
  target: number;
  period: GoalPeriod;
  direction: "atLeast" | "atMost";
}

export interface GroupDTO {
  id: string;
  name: string;
  description: string;
  icon: string;
  color: string;
  fields: FieldDef[];
  order: number;
  trackerCount?: number;
  createdAt: string;
  updatedAt: string;
}

export interface TrackerSummary {
  total: number;
  count: number;
  today: number;
  week: number;
  month: number;
  lastEntryAt: string | null;
  streak: number;
  goalProgress: number | null;
  sparkline: number[];
}

export interface TrackerDTO {
  id: string;
  name: string;
  slug: string;
  description: string;
  kind: TrackerKind;
  icon: string;
  color: string;
  groupId: string | null;
  config: TrackerConfig;
  fields: FieldDef[];
  goal: Goal | null;
  pinned: boolean;
  archived: boolean;
  order: number;
  runningEntry: EntryDTO | null;
  summary?: TrackerSummary;
  createdAt: string;
  updatedAt: string;
}

export interface FuelData {
  volume: number;
  unitPrice: number | null;
  odometer: number | null;
  fullTank: boolean;
  station?: string;
}

export interface EntryDTO {
  id: string;
  trackerId: string;
  timestamp: string;
  endedAt: string | null;
  value: number | null;
  note: string;
  tags: string[];
  props: Record<string, unknown>;
  fuel: FuelData | null;
  source: "app" | "api" | "import";
  createdAt: string;
  updatedAt: string;
}

export interface SeriesPoint {
  date: string;
  /** null when the bucket has no entries and the aggregation is not additive. */
  value: number | null;
  count: number;
}

export interface TrackerStats {
  summary: TrackerSummary;
  series: SeriesPoint[];
  bucket: "day" | "week" | "month";
  heatmap: { date: string; value: number; count: number }[];
  byWeekday: { weekday: number; value: number; count: number }[];
  byHour: { hour: number; value: number; count: number }[];
  avgPerEntry: number;
  min: number | null;
  max: number | null;
  fuel: FuelStats | null;
}

export interface FuelStats {
  totalVolume: number;
  totalCost: number;
  distance: number;
  efficiency: number | null; // distance per volume
  costPerDistance: number | null;
  avgUnitPrice: number | null;
  efficiencySeries: { date: string; value: number }[];
}

export interface OverviewStats {
  trackers: number;
  entriesToday: number;
  entriesWeek: number;
  entriesTotal: number;
  activeTimers: number;
  activity: SeriesPoint[];
  heatmap: { date: string; value: number; count: number }[];
  byKind: { kind: TrackerKind; count: number }[];
  topTrackers: { id: string; name: string; color: string; icon: string; count: number }[];
}

export interface ApiKeyDTO {
  id: string;
  name: string;
  prefix: string;
  scopes: ("read" | "write")[];
  lastUsedAt: string | null;
  expiresAt: string | null;
  createdAt: string;
}

export interface AppSettingsDTO {
  appName: string;
  registrationMode: "closed" | "open" | "restricted";
  allowedDomains: string[];
  allowedEmails: string[];
}

export interface Paged<T> {
  items: T[];
  total: number;
  page: number;
  limit: number;
}
