import "server-only";
import { connectDb } from "./mongo";
import { Settings } from "@/models";
import type { AppSettingsDTO } from "@/lib/types";
import { env } from "./env";

export async function getAppSettings(): Promise<AppSettingsDTO> {
  await connectDb();
  const doc = await Settings.findById("app").lean();
  return {
    appName: doc?.appName ?? env.appName,
    registrationMode: doc?.registrationMode ?? "closed",
    allowedDomains: doc?.allowedDomains ?? [],
    allowedEmails: doc?.allowedEmails ?? [],
  };
}

export async function updateAppSettings(patch: Partial<AppSettingsDTO>): Promise<AppSettingsDTO> {
  await connectDb();
  await Settings.findByIdAndUpdate("app", { $set: patch }, { upsert: true, new: true, setDefaultsOnInsert: true });
  return getAppSettings();
}

export function isEmailAllowed(settings: AppSettingsDTO, email: string): boolean {
  const normalized = email.trim().toLowerCase();
  if (settings.registrationMode === "open") return true;
  if (settings.registrationMode === "closed") return false;
  const domain = normalized.split("@")[1] ?? "";
  return settings.allowedEmails.includes(normalized) || settings.allowedDomains.includes(domain);
}
