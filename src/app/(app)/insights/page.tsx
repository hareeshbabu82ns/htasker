"use client";
import Link from "next/link";
import { useQueries } from "@tanstack/react-query";
import { useMemo, useState } from "react";
import { Cell, Pie, PieChart, ResponsiveContainer } from "recharts";
import { PageHeader } from "@/components/app/shell";
import { Card, CardHeader, Skeleton } from "@/components/ui/card";
import { Segmented } from "@/components/ui/segmented";
import { IconChip } from "@/components/ui/icon";
import { AreaTrend, MultiLine, longDate, shortDate } from "@/components/charts/charts";
import { Heatmap } from "@/components/charts/heatmap";
import { useOverview, useTrackers } from "@/hooks/queries";
import { api } from "@/lib/api-client";
import { KINDS } from "@/lib/kinds";
import { formatNumber } from "@/lib/format";
import type { TrackerStats } from "@/lib/types";
import { cn } from "@/lib/utils";

export default function InsightsPage() {
  const overview = useOverview();
  const trackers = useTrackers();
  const [selected, setSelected] = useState<string[]>([]);
  const [range, setRange] = useState<"30d" | "90d" | "1y">("30d");
  const [normalize, setNormalize] = useState<"raw" | "pct">("pct");

  const chosen = useMemo(() => {
    const all = trackers.data ?? [];
    const ids = selected.length > 0 ? selected : all.slice(0, 3).map((t) => t.id);
    return all.filter((t) => ids.includes(t.id));
  }, [selected, trackers.data]);

  const statsQueries = useQueries({
    queries: chosen.map((t) => ({ queryKey: ["tracker", t.id, "stats", range], queryFn: () => api.get<TrackerStats>(`/trackers/${t.id}/stats?range=${range}`) })),
  });

  const compareData = useMemo(() => {
    const first = statsQueries[0]?.data;
    if (first === undefined) return [];
    return first.series.map((p, i) => {
      const row: Record<string, string | number | null> = { date: p.date };
      chosen.forEach((t, idx) => {
        const st = statsQueries[idx]?.data;
        const v = st?.series[i]?.value ?? null;
        const max = Math.max(...(st?.series.map((s) => s.value ?? 0) ?? [1]), 1e-9);
        row[t.id] = v === null ? null : normalize === "pct" ? Math.round((v / max) * 100) : v;
      });
      return row;
    });
  }, [statsQueries, chosen, normalize]);
  const bucket = statsQueries[0]?.data?.bucket ?? "day";

  const toggle = (id: string) => setSelected((s) => (s.includes(id) ? s.filter((x) => x !== id) : s.length >= 5 ? s : [...(s.length === 0 ? chosen.map((c) => c.id).filter((c) => c !== id) : s), id]));

  const totalKinds = overview.data?.byKind.reduce((a, b) => a + b.count, 0) ?? 0;

  return (
    <>
      <PageHeader title="Insights" description="See patterns across everything you track." />
      <div className="grid gap-4 xl:grid-cols-3">
        <Card className="xl:col-span-2">
          <CardHeader title="Daily activity" description="Entries per day, last 30 days" />
          <div className="px-2 pb-4 pt-2 sm:px-4">
            {overview.data === undefined ? <Skeleton className="mx-3 h-60" /> : <AreaTrend data={overview.data.activity.map((a) => ({ date: a.date, value: a.value }))} xKey="date" yKey="value" color="#22c3a6" height={240} format={(v) => formatNumber(v, 0)} xFormat={(d) => shortDate(d)} labelFormat={(d) => longDate(d)} />}
          </div>
        </Card>
        <Card>
          <CardHeader title="Tracker mix" description="By kind" />
          <div className="flex items-center gap-4 p-5 sm:p-6">
            <div className="relative size-40 shrink-0">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie data={overview.data?.byKind ?? []} dataKey="count" nameKey="kind" innerRadius="68%" outerRadius="100%" paddingAngle={3} stroke="none" cornerRadius={6} animationDuration={900}>
                    {(overview.data?.byKind ?? []).map((k) => (
                      <Cell key={k.kind} fill={KINDS[k.kind].color} />
                    ))}
                  </Pie>
                </PieChart>
              </ResponsiveContainer>
              <div className="absolute inset-0 grid place-items-center text-center">
                <div>
                  <div className="text-2xl font-semibold tabular">{totalKinds}</div>
                  <div className="text-[11px] text-fg-subtle">trackers</div>
                </div>
              </div>
            </div>
            <ul className="min-w-0 flex-1 space-y-2">
              {(overview.data?.byKind ?? []).map((k) => (
                <li key={k.kind} className="flex items-center gap-2 text-sm">
                  <span className="size-2.5 rounded-full" style={{ background: KINDS[k.kind].color }} />
                  <span className="flex-1 truncate text-fg-muted">{KINDS[k.kind].label}</span>
                  <span className="font-medium tabular">{k.count}</span>
                </li>
              ))}
            </ul>
          </div>
        </Card>
      </div>

      <Card className="mt-4">
        <CardHeader
          title="Compare trackers"
          description="Pick up to 5 trackers to overlay their trends"
          action={
            <div className="flex flex-wrap justify-end gap-2">
              <Segmented size="sm" value={normalize} onChange={setNormalize} options={[{ value: "pct", label: "% of peak" }, { value: "raw", label: "Raw" }]} />
              <Segmented size="sm" value={range} onChange={setRange} options={[{ value: "30d", label: "30D" }, { value: "90d", label: "90D" }, { value: "1y", label: "1Y" }]} />
            </div>
          }
        />
        <div className="no-scrollbar flex gap-2 overflow-x-auto px-5 pt-4 sm:flex-wrap sm:px-6">
          {(trackers.data ?? []).map((t) => {
            const on = chosen.some((c) => c.id === t.id);
            return (
              <button
                key={t.id}
                type="button"
                onClick={() => toggle(t.id)}
                aria-pressed={on}
                className={cn("flex h-9 shrink-0 items-center gap-2 rounded-full border px-3 text-sm transition-all", on ? "border-transparent text-white" : "border-line text-fg-muted hover:text-fg")}
                style={on ? { background: t.color } : undefined}
              >
                {t.name}
              </button>
            );
          })}
        </div>
        <div className="px-2 pb-4 pt-4 sm:px-4">
          {compareData.length === 0 ? (
            <Skeleton className="mx-3 h-72" />
          ) : (
            <MultiLine data={compareData} xKey="date" series={chosen.map((t) => ({ key: t.id, name: t.name, color: t.color }))} height={300} format={(v) => (normalize === "pct" ? `${Math.round(v)}%` : formatNumber(v, 1))} xFormat={(d) => shortDate(d, bucket)} labelFormat={(d) => longDate(d, bucket)} />
          )}
        </div>
      </Card>

      <div className="mt-4 grid gap-4 xl:grid-cols-3">
        <Card className="xl:col-span-2">
          <CardHeader title="Year in entries" />
          <div className="px-5 pb-5 pt-4 sm:px-6">{overview.data === undefined ? <Skeleton className="h-28" /> : <Heatmap data={overview.data.heatmap} color="#22c3a6" />}</div>
        </Card>
        <Card>
          <CardHeader title="Most active" description="Last 30 days" />
          <ul className="space-y-1 p-3">
            {(overview.data?.topTrackers ?? []).map((t, i) => {
              const max = overview.data?.topTrackers[0]?.count ?? 1;
              return (
                <li key={t.id}>
                  <Link href={`/trackers/${t.id}`} className="flex items-center gap-3 rounded-2xl px-2 py-2 transition hover:bg-input">
                    <span className="w-4 text-xs text-fg-subtle tabular">{i + 1}</span>
                    <IconChip icon={t.icon} color={t.color} size="sm" />
                    <div className="min-w-0 flex-1">
                      <div className="truncate text-sm font-medium">{t.name}</div>
                      <div className="mt-1 h-1.5 overflow-hidden rounded-full bg-input">
                        <div className="h-full rounded-full transition-all duration-700" style={{ width: `${(t.count / max) * 100}%`, background: t.color }} />
                      </div>
                    </div>
                    <span className="text-sm font-semibold tabular">{t.count}</span>
                  </Link>
                </li>
              );
            })}
            {overview.data?.topTrackers.length === 0 ? <li className="px-3 py-8 text-center text-sm text-fg-muted">No activity yet.</li> : null}
          </ul>
        </Card>
      </div>
    </>
  );
}
