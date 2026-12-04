import type { AppSettingsDTO } from "./types";

export function isEmailAllowed(settings: AppSettingsDTO, email: string): boolean {
  const normalized = email.trim().toLowerCase();
  if (settings.registrationMode === "open") return true;
  if (settings.registrationMode === "closed") return false;
  const domain = normalized.split("@")[1] ?? "";
  // A listed domain also admits its subdomains (example.com allows mail.example.com).
  return settings.allowedEmails.includes(normalized) || settings.allowedDomains.some((d) => domain === d || domain.endsWith(`.${d}`));
}
