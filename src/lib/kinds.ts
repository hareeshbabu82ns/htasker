import type { Aggregation, TrackerConfig, TrackerKind } from "./types";

export interface KindMeta {
  kind: TrackerKind;
  label: string;
  tagline: string;
  icon: string;
  color: string;
  aggregation: Aggregation;
  defaults: TrackerConfig;
  /** Does an entry need a numeric value typed in by the user? */
  needsValue: boolean;
  examples: string[];
}

export const KINDS: Record<TrackerKind, KindMeta> = {
  timer: {
    kind: "timer",
    label: "Timer",
    tagline: "Start and stop a live stopwatch",
    icon: "timer",
    color: "#7c5cff",
    aggregation: "sum",
    defaults: {},
    needsValue: false,
    examples: ["Deep work", "Reading", "Commute"],
  },
  duration: {
    kind: "duration",
    label: "Duration",
    tagline: "Log time spent after the fact",
    icon: "hourglass",
    color: "#5b8cff",
    aggregation: "sum",
    defaults: {},
    needsValue: true,
    examples: ["Sleep", "Workout", "Meditation"],
  },
  counter: {
    kind: "counter",
    label: "Counter",
    tagline: "Tap to count up in steps",
    icon: "plus-circle",
    color: "#22c3a6",
    aggregation: "sum",
    defaults: { step: 1 },
    needsValue: false,
    examples: ["Glasses of water", "Push-ups", "Cigarettes"],
  },
  amount: {
    kind: "amount",
    label: "Amount",
    tagline: "Money spent or earned",
    icon: "wallet",
    color: "#f5a524",
    aggregation: "sum",
    defaults: { currency: "USD", decimals: 2 },
    needsValue: true,
    examples: ["Coffee", "Groceries", "Freelance income"],
  },
  number: {
    kind: "number",
    label: "Measurement",
    tagline: "Any number with a unit",
    icon: "ruler",
    color: "#06b6d4",
    aggregation: "last",
    defaults: { unit: "", decimals: 1 },
    needsValue: true,
    examples: ["Body weight", "Blood pressure", "Steps"],
  },
  occurrence: {
    kind: "occurrence",
    label: "Occurrence",
    tagline: "Log that something happened",
    icon: "circle-check",
    color: "#10b981",
    aggregation: "count",
    defaults: {},
    needsValue: false,
    examples: ["Headache", "Watered plants", "Took vitamins"],
  },
  event: {
    kind: "event",
    label: "Event",
    tagline: "Milestones and dated happenings",
    icon: "calendar-heart",
    color: "#ec4899",
    aggregation: "count",
    defaults: {},
    needsValue: false,
    examples: ["Haircut", "Car service", "Doctor visit"],
  },
  rating: {
    kind: "rating",
    label: "Rating",
    tagline: "Score on a scale",
    icon: "star",
    color: "#facc15",
    aggregation: "avg",
    defaults: { ratingMax: 5 },
    needsValue: true,
    examples: ["Mood", "Sleep quality", "Energy"],
  },
  fuel: {
    kind: "fuel",
    label: "Fuel log",
    tagline: "Fill-ups, efficiency and cost per distance",
    icon: "fuel",
    color: "#f97316",
    aggregation: "sum",
    defaults: { currency: "USD", distanceUnit: "km", volumeUnit: "L", decimals: 2 },
    needsValue: false,
    examples: ["Family car", "Motorbike", "Van"],
  },
};

export function aggregationFor(kind: TrackerKind, config: TrackerConfig): Aggregation {
  return config.aggregation ?? KINDS[kind].aggregation;
}

export function isDurationKind(kind: TrackerKind): boolean {
  return kind === "timer" || kind === "duration";
}
