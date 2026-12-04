import type { TrackerConfig, TrackerKind } from "./types";
import { isDurationKind } from "./kinds";

export function formatDuration(totalSeconds: number, opts: { compact?: boolean; clock?: boolean } = {}): string {
  const s = Math.max(0, Math.round(totalSeconds));
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  const sec = s % 60;
  if (opts.clock === true) {
    const pad = (n: number) => n.toString().padStart(2, "0");
    return h > 0 ? `${h}:${pad(m)}:${pad(sec)}` : `${pad(m)}:${pad(sec)}`;
  }
  if (h > 0) return opts.compact === true ? `${h}h ${m}m` : `${h}h ${m.toString().padStart(2, "0")}m`;
  if (m > 0) return `${m}m${opts.compact === true ? "" : ` ${sec}s`}`;
  return `${sec}s`;
}

export function formatNumber(value: number, decimals = 2): string {
  return new Intl.NumberFormat(undefined, { maximumFractionDigits: decimals }).format(value);
}

export function formatCompact(value: number): string {
  return new Intl.NumberFormat(undefined, { notation: "compact", maximumFractionDigits: 1 }).format(value);
}

export function formatCurrency(value: number, currency = "USD", decimals = 2): string {
  try {
    return new Intl.NumberFormat(undefined, {
      style: "currency",
      currency,
      maximumFractionDigits: decimals,
      minimumFractionDigits: Math.min(decimals, 2),
    }).format(value);
  } catch {
    return `${formatNumber(value, decimals)} ${currency}`;
  }
}

export function formatValue(
  value: number | null | undefined,
  kind: TrackerKind,
  config: TrackerConfig,
  opts: { compact?: boolean } = {},
): string {
  if (value === null || value === undefined || Number.isNaN(value)) return "—";
  if (isDurationKind(kind)) return formatDuration(value, { compact: opts.compact });
  if (kind === "amount" || kind === "fuel") {
    return formatCurrency(value, config.currency ?? "USD", config.decimals ?? 2);
  }
  if (kind === "rating") return `${formatNumber(value, 1)} / ${config.ratingMax ?? 5}`;
  const num = opts.compact === true && Math.abs(value) >= 10_000 ? formatCompact(value) : formatNumber(value, config.decimals ?? 2);
  const unit = config.unit?.trim();
  return unit !== undefined && unit !== "" ? `${num} ${unit}` : num;
}

export function unitLabel(kind: TrackerKind, config: TrackerConfig): string {
  if (isDurationKind(kind)) return "time";
  if (kind === "amount" || kind === "fuel") return config.currency ?? "USD";
  if (kind === "rating") return `of ${config.ratingMax ?? 5}`;
  if (kind === "occurrence" || kind === "event") return "times";
  return config.unit ?? "";
}

export function relativeTime(iso: string | null, now = Date.now()): string {
  if (iso === null) return "never";
  const diff = Math.round((now - new Date(iso).getTime()) / 1000);
  const abs = Math.abs(diff);
  const rtf = new Intl.RelativeTimeFormat(undefined, { numeric: "auto" });
  if (abs < 45) return "just now";
  if (abs < 3600) return rtf.format(-Math.round(diff / 60), "minute");
  if (abs < 86_400) return rtf.format(-Math.round(diff / 3600), "hour");
  if (abs < 86_400 * 30) return rtf.format(-Math.round(diff / 86_400), "day");
  if (abs < 86_400 * 365) return rtf.format(-Math.round(diff / (86_400 * 30)), "month");
  return rtf.format(-Math.round(diff / (86_400 * 365)), "year");
}

export function slugify(input: string): string {
  return (
    input
      .normalize("NFKD")
      .replace(/[̀-ͯ]/g, "")
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-+|-+$/g, "")
      .slice(0, 60) || "tracker"
  );
}
