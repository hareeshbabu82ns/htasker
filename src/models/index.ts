import "server-only";
import mongoose, { Schema, type Model } from "mongoose";

type Id = mongoose.Types.ObjectId;
interface Timestamps {
  createdAt: Date;
  updatedAt: Date;
}
export interface FieldDefDoc {
  key: string;
  label: string;
  type: string;
  options?: string[];
  unit?: string;
  required?: boolean;
}
export interface GroupDoc extends Timestamps {
  _id: Id;
  userId: string;
  name: string;
  description: string;
  icon: string;
  color: string;
  fields: FieldDefDoc[];
  order: number;
}
export interface TrackerDoc extends Timestamps {
  _id: Id;
  userId: string;
  groupId: Id | null;
  name: string;
  slug: string;
  description: string;
  kind: string;
  icon: string;
  color: string;
  config: Record<string, unknown>;
  fields: FieldDefDoc[];
  goal: Record<string, unknown> | null;
  pinned: boolean;
  archived: boolean;
  order: number;
}
export interface FuelDoc {
  volume: number;
  unitPrice: number | null;
  odometer: number | null;
  fullTank: boolean;
  station?: string;
}
export interface EntryDoc extends Timestamps {
  _id: Id;
  userId: string;
  trackerId: Id;
  timestamp: Date;
  endedAt: Date | null;
  value: number | null;
  note: string;
  tags: string[];
  props: Record<string, unknown>;
  fuel: FuelDoc | null;
  running: boolean;
  source: "app" | "api" | "import";
}
export interface ApiKeyDoc extends Timestamps {
  _id: Id;
  userId: string;
  name: string;
  prefix: string;
  hash: string;
  scopes: string[];
  lastUsedAt: Date | null;
  expiresAt: Date | null;
}
export interface SettingsDoc {
  _id: string;
  appName: string;
  registrationMode: "closed" | "open" | "restricted";
  allowedDomains: string[];
  allowedEmails: string[];
}

const fieldDef = new Schema<FieldDefDoc>(
  {
    key: { type: String, required: true },
    label: { type: String, required: true },
    type: { type: String, required: true },
    options: { type: [String], default: undefined },
    unit: String,
    required: Boolean,
  },
  { _id: false },
);

const groupSchema = new Schema<GroupDoc>(
  {
    userId: { type: String, required: true, index: true },
    name: { type: String, required: true },
    description: { type: String, default: "" },
    icon: { type: String, default: "folder" },
    color: { type: String, default: "#7c5cff" },
    fields: { type: [fieldDef], default: [] },
    order: { type: Number, default: 0 },
  },
  { timestamps: true },
);

const trackerSchema = new Schema<TrackerDoc>(
  {
    userId: { type: String, required: true, index: true },
    groupId: { type: Schema.Types.ObjectId, default: null, index: true },
    name: { type: String, required: true },
    slug: { type: String, required: true },
    description: { type: String, default: "" },
    kind: { type: String, required: true },
    icon: { type: String, default: "activity" },
    color: { type: String, default: "#7c5cff" },
    config: { type: Schema.Types.Mixed, default: {} },
    fields: { type: [fieldDef], default: [] },
    goal: { type: Schema.Types.Mixed, default: null },
    pinned: { type: Boolean, default: false },
    archived: { type: Boolean, default: false },
    order: { type: Number, default: 0 },
  },
  { timestamps: true, minimize: false },
);
trackerSchema.index({ userId: 1, slug: 1 }, { unique: true });

const entrySchema = new Schema<EntryDoc>(
  {
    userId: { type: String, required: true },
    trackerId: { type: Schema.Types.ObjectId, required: true },
    timestamp: { type: Date, required: true },
    endedAt: { type: Date, default: null },
    value: { type: Number, default: null },
    note: { type: String, default: "" },
    tags: { type: [String], default: [] },
    props: { type: Schema.Types.Mixed, default: {} },
    fuel: {
      type: new Schema<FuelDoc>(
        {
          volume: Number,
          unitPrice: { type: Number, default: null },
          odometer: { type: Number, default: null },
          fullTank: { type: Boolean, default: true },
          station: String,
        },
        { _id: false },
      ),
      default: null,
    },
    running: { type: Boolean, default: false },
    source: { type: String, enum: ["app", "api", "import"], default: "app" },
  },
  { timestamps: true, minimize: false },
);
entrySchema.index({ userId: 1, trackerId: 1, timestamp: -1 });
entrySchema.index({ userId: 1, timestamp: -1 });
entrySchema.index({ userId: 1, running: 1 });

const apiKeySchema = new Schema<ApiKeyDoc>(
  {
    userId: { type: String, required: true, index: true },
    name: { type: String, required: true },
    prefix: { type: String, required: true },
    hash: { type: String, required: true, unique: true },
    scopes: { type: [String], default: ["read", "write"] },
    lastUsedAt: { type: Date, default: null },
    expiresAt: { type: Date, default: null },
  },
  { timestamps: true },
);

const settingsSchema = new Schema<SettingsDoc>(
  {
    _id: { type: String, default: "app" },
    appName: { type: String, default: "HTracker" },
    registrationMode: { type: String, enum: ["closed", "open", "restricted"], default: "closed" },
    allowedDomains: { type: [String], default: [] },
    allowedEmails: { type: [String], default: [] },
  },
  { timestamps: true },
);

function model<T>(name: string, schema: Schema<T>): Model<T> {
  const existing = mongoose.models[name] as Model<T> | undefined;
  return existing ?? mongoose.model<T>(name, schema);
}

export const Group = model<GroupDoc>("Group", groupSchema);
export const Tracker = model<TrackerDoc>("Tracker", trackerSchema);
export const Entry = model<EntryDoc>("Entry", entrySchema);
export const ApiKey = model<ApiKeyDoc>("ApiKey", apiKeySchema);
export const Settings = model<SettingsDoc>("Settings", settingsSchema);
