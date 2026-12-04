import { z } from "zod";
import { AGGREGATIONS, FIELD_TYPES, GOAL_PERIODS, TRACKER_KINDS } from "./types";

const objectId = z.string().regex(/^[a-f0-9]{24}$/i, "Invalid id");
const color = z.string().regex(/^#[0-9a-f]{6}$/i, "Invalid color");

export const fieldDefSchema = z.object({
  key: z
    .string()
    .min(1)
    .max(40)
    .regex(/^[a-z][a-z0-9_]*$/, "Use lowercase letters, numbers and underscores"),
  label: z.string().trim().min(1).max(60),
  type: z.enum(FIELD_TYPES),
  options: z.array(z.string().trim().min(1).max(60)).max(50).optional(),
  unit: z.string().trim().max(20).optional(),
  required: z.boolean().optional(),
});

const uniqueFields = z
  .array(fieldDefSchema)
  .max(30)
  .refine((fields) => new Set(fields.map((f) => f.key)).size === fields.length, "Field keys must be unique");

export const groupInputSchema = z.object({
  name: z.string().trim().min(1).max(60),
  description: z.string().trim().max(500).default(""),
  icon: z.string().min(1).max(40).default("folder"),
  color: color.default("#7c5cff"),
  fields: uniqueFields.default([]),
  order: z.number().int().optional(),
});
export const groupPatchSchema = groupInputSchema.partial();

export const trackerConfigSchema = z.object({
  unit: z.string().trim().max(20).optional(),
  currency: z.string().trim().length(3).toUpperCase().optional(),
  decimals: z.number().int().min(0).max(6).optional(),
  step: z.number().positive().max(1_000_000).optional(),
  ratingMax: z.number().int().min(3).max(10).optional(),
  distanceUnit: z.enum(["km", "mi"]).optional(),
  volumeUnit: z.enum(["L", "gal"]).optional(),
  aggregation: z.enum(AGGREGATIONS).optional(),
});

export const goalSchema = z.object({
  target: z.number().positive(),
  period: z.enum(GOAL_PERIODS),
  direction: z.enum(["atLeast", "atMost"]),
});

export const trackerInputSchema = z.object({
  name: z.string().trim().min(1).max(80),
  description: z.string().trim().max(1000).default(""),
  kind: z.enum(TRACKER_KINDS),
  icon: z.string().min(1).max(40).default("activity"),
  color: color.default("#7c5cff"),
  groupId: objectId.nullable().default(null),
  config: trackerConfigSchema.default({}),
  fields: uniqueFields.default([]),
  goal: goalSchema.nullable().default(null),
  pinned: z.boolean().default(false),
  archived: z.boolean().default(false),
  order: z.number().int().optional(),
});
export const trackerPatchSchema = trackerInputSchema.omit({ kind: true }).partial();

export const fuelSchema = z.object({
  volume: z.number().positive(),
  unitPrice: z.number().nonnegative().nullable().default(null),
  odometer: z.number().nonnegative().nullable().default(null),
  fullTank: z.boolean().default(true),
  station: z.string().trim().max(120).optional(),
});

const dateInput = z.union([z.string(), z.number(), z.date()]).pipe(z.coerce.date());

export const entryInputSchema = z.object({
  timestamp: dateInput.optional(),
  endedAt: dateInput.nullable().optional(),
  value: z.number().finite().nullable().optional(),
  note: z.string().max(5000).default(""),
  tags: z.array(z.string().trim().min(1).max(40)).max(20).default([]),
  props: z.record(z.string(), z.unknown()).default({}),
  fuel: fuelSchema.nullable().optional(),
});
export const entryPatchSchema = entryInputSchema.partial();

/** External push: target a tracker by id, slug or name. */
export const externalEntrySchema = entryInputSchema.extend({
  tracker: z.string().min(1).max(120),
});

export const apiKeyInputSchema = z.object({
  name: z.string().trim().min(1).max(60),
  scopes: z.array(z.enum(["read", "write"])).min(1).default(["read", "write"]),
  expiresInDays: z.number().int().min(1).max(3650).nullable().default(null),
});

/** Accepts "example.com", "@example.com", "*.example.com", "https://example.com/", "home.lan". */
export function normalizeDomain(input: string): string {
  return input
    .trim()
    .toLowerCase()
    .replace(/^[a-z]+:\/\//, "")
    .replace(/^.*@/, "")
    .replace(/^\*\./, "")
    .replace(/[/?#].*$/, "")
    .replace(/:\d+$/, "")
    .replace(/\.+$/, "");
}

const domainSchema = z
  .string()
  .transform(normalizeDomain)
  .pipe(
    z
      .string()
      .min(1, "Domain is empty")
      .max(253)
      .regex(/^(?=.{1,253}$)([a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?)(\.[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?)*$/, "Use a domain like example.com"),
  );

export const settingsPatchSchema = z.object({
  appName: z.string().trim().min(1).max(40).optional(),
  registrationMode: z.enum(["closed", "open", "restricted"]).optional(),
  allowedDomains: z
    .array(domainSchema)
    .max(200)
    .transform((list) => [...new Set(list)])
    .optional(),
  allowedEmails: z
    .array(z.string().trim().toLowerCase().pipe(z.email("Use a full email like name@example.com")))
    .max(1000)
    .transform((list) => [...new Set(list)])
    .optional(),
});

export { objectId };
