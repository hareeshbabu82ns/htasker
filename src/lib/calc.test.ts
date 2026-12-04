import { describe, expect, it } from "vitest";
import { computeFuel, pick, streakFrom } from "./calc";
import { addDays, weekStart, dayRange } from "./dates";
import { formatDuration, formatValue, slugify } from "./format";

const b = (sum: number, count: number, last: number) => ({ sum, count, max: last, min: last, last });

describe("pick", () => {
  const days = [b(10, 2, 6), b(5, 1, 5), b(9, 3, 1)];
  it("aggregates sums, counts and averages", () => {
    expect(pick(days, "sum")).toBe(24);
    expect(pick(days, "count")).toBe(6);
    expect(pick(days, "avg")).toBe(4);
  });
  it("returns the latest value and extremes", () => {
    expect(pick(days, "last")).toBe(1);
    expect(pick(days, "max")).toBe(6);
    expect(pick(days, "min")).toBe(1);
  });
  it("is zero for no data", () => expect(pick([], "sum")).toBe(0));
});

describe("streakFrom", () => {
  it("counts consecutive days ending today or yesterday", () => {
    expect(streakFrom(new Set(["2026-03-01", "2026-03-02", "2026-03-03"]), "2026-03-03")).toBe(3);
    expect(streakFrom(new Set(["2026-03-01", "2026-03-02"]), "2026-03-03")).toBe(2);
    expect(streakFrom(new Set(["2026-03-01"]), "2026-03-03")).toBe(0);
  });
});

describe("dates", () => {
  it("handles month boundaries and Monday week starts", () => {
    expect(addDays("2026-02-28", 1)).toBe("2026-03-01");
    expect(weekStart("2026-12-03")).toBe("2026-11-30");
    expect(dayRange("2026-12-30", "2027-01-02")).toHaveLength(4);
  });
});

describe("computeFuel", () => {
  const fill = (day: number, volume: number, odometer: number | null, fullTank = true, value: number | null = volume * 2) => ({
    timestamp: new Date(Date.UTC(2026, 0, day)),
    value,
    fuel: { volume, unitPrice: 2, odometer, fullTank },
  });
  it("uses the full-to-full method", () => {
    const stats = computeFuel([fill(1, 40, 1000), fill(10, 20, 1300, false), fill(20, 30, 1750)], "UTC");
    // 750 km on 50 L between the two full fill-ups
    expect(stats.distance).toBe(750);
    expect(stats.efficiency).toBe(15);
    expect(stats.costPerDistance).toBeCloseTo(100 / 750);
    expect(stats.totalVolume).toBe(90);
    expect(stats.efficiencySeries).toEqual([{ date: "2026-01-20", value: 15 }]);
  });
  it("returns null efficiency without two full readings", () => {
    expect(computeFuel([fill(1, 40, 1000)], "UTC").efficiency).toBeNull();
  });
});

describe("format", () => {
  it("formats durations", () => {
    expect(formatDuration(3725)).toBe("1h 02m");
    expect(formatDuration(65, { clock: true })).toBe("01:05");
  });
  it("formats values by kind", () => {
    expect(formatValue(12.5, "number", { unit: "kg", decimals: 1 })).toBe("12.5 kg");
    expect(formatValue(4, "rating", { ratingMax: 5 })).toBe("4 / 5");
  });
  it("slugifies names", () => expect(slugify("Café  Latte!")).toBe("cafe-latte"));
});

import { normalizeDomain, settingsPatchSchema } from "./schemas";
import { isEmailAllowed } from "./registration";

describe("registration allow-list", () => {
  it("normalizes the ways people type domains", () => {
    for (const raw of ["Example.com", "@example.com", "*.example.com", "https://example.com/", "user@example.com", "example.com.", " example.com:443 "]) {
      expect(normalizeDomain(raw)).toBe("example.com");
    }
  });
  it("accepts real-world domains and rejects junk", () => {
    const ok = settingsPatchSchema.safeParse({ allowedDomains: ["@gmail.com", "home.lan", "xn--bcher-kva.de", "sub.company.co.uk", "localhost", "my-company.io"] });
    expect(ok.success).toBe(true);
    expect(ok.data?.allowedDomains).toEqual(["gmail.com", "home.lan", "xn--bcher-kva.de", "sub.company.co.uk", "localhost", "my-company.io"]);
    expect(settingsPatchSchema.safeParse({ allowedDomains: ["exa mple.com"] }).success).toBe(false);
    expect(settingsPatchSchema.safeParse({ allowedDomains: ["-bad.com"] }).success).toBe(false);
  });
  it("matches domains, subdomains and listed emails", () => {
    const s = { appName: "x", registrationMode: "restricted" as const, allowedDomains: ["example.com"], allowedEmails: ["friend@gmail.com"] };
    expect(isEmailAllowed(s, "a@example.com")).toBe(true);
    expect(isEmailAllowed(s, "a@mail.example.com")).toBe(true);
    expect(isEmailAllowed(s, "a@notexample.com")).toBe(false);
    expect(isEmailAllowed(s, "Friend@Gmail.com")).toBe(true);
    expect(isEmailAllowed({ ...s, registrationMode: "closed" }, "a@example.com")).toBe(false);
    expect(isEmailAllowed({ ...s, registrationMode: "open" }, "x@y.z")).toBe(true);
  });
});
