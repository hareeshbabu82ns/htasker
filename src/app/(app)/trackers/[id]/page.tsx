"use client";
import Link from "next/link";
import { use, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { motion } from "motion/react";
import { Archive, ArchiveRestore, ArrowLeft, ChevronLeft, ChevronRight, Download, Flame, MoreHorizontal, Pencil, Pin, PinOff, Plus, Search, Trash2 } from "lucide-react";
import { useShell } from "@/components/app/shell-context";
import { Button } from "@/components/ui/button";
import { Badge, Card, CardHeader, Skeleton } from "@/components/ui/card";
import { IconChip } from "@/components/ui/icon";
import { Segmented } from "@/components/ui/segmented";
import { MenuContent, MenuItem, MenuRoot, MenuSeparator, MenuTrigger } from "@/components/ui/menu";
import { useConfirm } from "@/components/ui/confirm";
import { AnimatedNumber } from "@/components/ui/animated-number";
import { EmptyState } from "@/components/ui/empty";
import { AreaTrend, Bars, longDate, shortDate } from "@/components/charts/charts";
import { Heatmap } from "@/components/charts/heatmap";
import { Ring } from "@/components/charts/ring";
import { EntryRow } from "@/components/trackers/entry-row";
import { QuickAction } from "@/components/trackers/quick-action";
import { useTrackerFields } from "@/components/trackers/entry-form";
import { useDeleteTracker, useEntries, useGroups, useSaveTracker, useTracker, useTrackerStats } from "@/hooks/queries";
import { useDebounced } from "@/hooks/use-debounced";
import { formatDuration, formatNumber, formatValue, relativeTime } from "@/lib/format";
import { KINDS, aggregationFor } from "@/lib/kinds";
import type { TrackerDTO } from "@/lib/types";
import { download } from "@/lib/download";

const RANGES = [
  { value: "7d", label: "7D" },
  { value: "30d", label: "30D" },
  { value: "90d", label: "90D" },
  { value: "1y", label: "1Y" },
  { value: "all", label: "All" },
] as const;
type Range = (typeof RANGES)[number]["value"];
const WEEKDAYS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];

function Metric({ label, value, sub, index }: { label: string; value: React.ReactNode; sub?: string; index: number }) {
  return (
    <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: index * 0.04, duration: 0.4 }} className="surface rounded-2xl p-4">
      <div className="text-[11px] font-medium uppercase tracking-wider text-fg-subtle">{label}</div>
      <div className="mt-1.5 truncate text-xl font-semibold tracking-tight tabular sm:text-2xl">{value}</div>
      {sub !== undefined ? <div className="mt-0.5 truncate text-xs text-fg-subtle">{sub}</div> : null}
    </motion.div>
  );
}

function fmt(t: TrackerDTO) {
  return (v: number) => (t.kind === "occurrence" || t.kind === "event" ? formatNumber(v, 1) : formatValue(v, t.kind, t.config, { compact: true }));
}

function axisFmt(t: TrackerDTO) {
  return (v: number) => (t.kind === "timer" || t.kind === "duration" ? formatDuration(v, { compact: true }) : formatNumber(v, 1));
}

export default function TrackerPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const router = useRouter();
  const { openEntry, openTrackerForm } = useShell();
  const confirm = useConfirm();
  const tracker = useTracker(id);
  const groups = useGroups();
  const [range, setRange] = useState<Range>("30d");
  const stats = useTrackerStats(id, range);
  const [page, setPage] = useState(1);
  const [q, setQ] = useState("");
  const debouncedQ = useDebounced(q, 300);
  const entries = useEntries(id, page, debouncedQ);
  const save = useSaveTracker();
  const del = useDeleteTracker();
  const fields = useTrackerFields(tracker.data ?? null);

  const t = tracker.data;
  const group = groups.data?.find((g) => g.id === t?.groupId);
  const format = useMemo(() => (t === undefined ? (v: number) => String(v) : fmt(t)), [t]);
  const yFormat = useMemo(() => (t === undefined ? (v: number) => String(v) : axisFmt(t)), [t]);

  if (tracker.isError) {
    return <EmptyState icon={<Search />} title="Tracker not found" description="It may have been deleted." action={<Button onClick={() => router.push("/trackers")}>Back to trackers</Button>} />;
  }
  if (t === undefined) {
    return (
      <div className="space-y-4">
        <Skeleton className="h-24" />
        <div className="grid grid-cols-2 gap-3 lg:grid-cols-6">
          {Array.from({ length: 6 }, (_, i) => (
            <Skeleton key={i} className="h-24" />
          ))}
        </div>
        <Skeleton className="h-80" />
      </div>
    );
  }

  const s = stats.data?.summary ?? t.summary;
  const agg = aggregationFor(t.kind, t.config);
  const useBars = agg === "sum" || agg === "count";
  const series = (stats.data?.series ?? []).map((p) => ({ date: p.date, value: p.value }));
  const bucket = stats.data?.bucket ?? "day";
  const totalPages = entries.data === undefined ? 1 : Math.max(1, Math.ceil(entries.data.total / entries.data.limit));

  const metricValue = (v: number | undefined) => (v === undefined ? "—" : <AnimatedNumber value={v} format={format} />);

  return (
    <>
      <Link href="/trackers" className="mb-4 inline-flex items-center gap-1 text-sm text-fg-muted transition hover:text-fg">
        <ArrowLeft className="size-4" /> Trackers
      </Link>

      <div className="relative mb-6 overflow-hidden rounded-[28px] border border-line p-5 sm:p-7" style={{ background: `linear-gradient(135deg, ${t.color}26, transparent 55%)` }}>
        <div className="pointer-events-none absolute -right-20 -top-20 size-72 rounded-full opacity-25 blur-3xl" style={{ background: t.color }} />
        <div className="relative flex flex-col gap-5 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex min-w-0 items-center gap-4">
            <IconChip icon={t.icon} color={t.color} size="xl" />
            <div className="min-w-0">
              <div className="mb-1 flex flex-wrap items-center gap-1.5">
                <Badge>{KINDS[t.kind].label}</Badge>
                {group !== undefined ? <Badge style={{ color: group.color }}>{group.name}</Badge> : null}
                {t.archived ? <Badge>Archived</Badge> : null}
                {s !== undefined && s.streak > 1 ? (
                  <Badge className="text-warning">
                    <Flame className="size-3" /> {s.streak}-day streak
                  </Badge>
                ) : null}
              </div>
              <h1 className="truncate text-2xl font-semibold tracking-tight md:text-3xl">{t.name}</h1>
              <p className="mt-0.5 line-clamp-2 text-sm text-fg-muted">{t.description !== "" ? t.description : `Last entry ${relativeTime(s?.lastEntryAt ?? null)}`}</p>
            </div>
          </div>
          <div className="flex shrink-0 items-center gap-2">
            <QuickAction tracker={t} size="lg" />
            {t.kind === "timer" || t.kind === "counter" || t.kind === "occurrence" || t.kind === "event" ? (
              <Button variant="secondary" size="lg" onClick={() => openEntry(t)}>
                <Plus /> <span className="max-sm:hidden">Manual entry</span>
              </Button>
            ) : null}
            <MenuRoot>
              <MenuTrigger asChild>
                <Button variant="secondary" size="icon" className="size-12 rounded-2xl" aria-label="Tracker actions">
                  <MoreHorizontal />
                </Button>
              </MenuTrigger>
              <MenuContent>
                <MenuItem icon={<Pencil />} onSelect={() => openTrackerForm(t)}>
                  Edit tracker
                </MenuItem>
                <MenuItem icon={t.pinned ? <PinOff /> : <Pin />} onSelect={() => save.mutate({ id: t.id, data: { pinned: !t.pinned } })}>
                  {t.pinned ? "Unpin" : "Pin to top"}
                </MenuItem>
                <MenuItem icon={t.archived ? <ArchiveRestore /> : <Archive />} onSelect={() => save.mutate({ id: t.id, data: { archived: !t.archived } })}>
                  {t.archived ? "Restore" : "Archive"}
                </MenuItem>
                <MenuItem icon={<Download />} onSelect={() => download(`/api/v1/export?format=csv&trackerId=${t.id}`)}>
                  Export CSV
                </MenuItem>
                <MenuSeparator />
                <MenuItem
                  danger
                  icon={<Trash2 />}
                  onSelect={async () => {
                    const ok = await confirm({ title: `Delete ${t.name}?`, description: "The tracker and all of its entries will be permanently deleted. Export first if you want a backup.", confirmLabel: "Delete forever", danger: true });
                    if (ok) del.mutate(t.id, { onSuccess: () => router.replace("/trackers") });
                  }}
                >
                  Delete
                </MenuItem>
              </MenuContent>
            </MenuRoot>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-6">
        {agg === "last" ? (
          <>
            <Metric index={0} label="Latest" value={metricValue(s?.total)} sub={relativeTime(s?.lastEntryAt ?? null)} />
            <Metric index={1} label="Average" value={metricValue(stats.data?.avgPerEntry)} sub={RANGES.find((r) => r.value === range)?.label} />
            <Metric index={2} label="Lowest" value={stats.data?.min === null || stats.data === undefined ? "—" : format(stats.data.min)} />
            <Metric index={3} label="Highest" value={stats.data?.max === null || stats.data === undefined ? "—" : format(stats.data.max)} />
          </>
        ) : (
          <>
            <Metric index={0} label="Today" value={metricValue(s?.today)} />
            <Metric index={1} label="This week" value={metricValue(s?.week)} />
            <Metric index={2} label="This month" value={metricValue(s?.month)} />
            <Metric index={3} label="All time" value={metricValue(s?.total)} />
          </>
        )}
        <Metric index={4} label="Entries" value={s === undefined ? "—" : <AnimatedNumber value={s.count} format={(n) => Math.round(n).toLocaleString()} />} sub={`Avg ${stats.data === undefined ? "—" : format(stats.data.avgPerEntry)}`} />
        <Metric index={5} label="Streak" value={s === undefined ? "—" : `${s.streak} day${s.streak === 1 ? "" : "s"}`} sub={`Last ${relativeTime(s?.lastEntryAt ?? null)}`} />
      </div>

      <div className="mt-4 grid gap-4 xl:grid-cols-[minmax(0,1fr)_420px] 2xl:grid-cols-[minmax(0,1fr)_480px]">
        <div className="min-w-0 space-y-4">
          <Card>
            <CardHeader
              title="Trend"
              description={`${agg === "sum" ? "Total" : agg === "count" ? "Entries" : agg === "avg" ? "Average" : agg === "last" ? "Latest value" : agg === "max" ? "Maximum" : "Minimum"} per ${bucket}`}
              action={<Segmented size="sm" value={range} onChange={(v) => { setRange(v); }} options={RANGES.map((r) => ({ value: r.value, label: r.label }))} />}
            />
            <div className="px-2 pb-4 pt-3 sm:px-4">
              {stats.data === undefined ? (
                <Skeleton className="mx-3 h-[280px]" />
              ) : useBars ? (
                <Bars data={series} xKey="date" yKey="value" color={t.color} height={280} format={yFormat} xFormat={(d) => shortDate(d, bucket)} labelFormat={(d) => longDate(d, bucket)} />
              ) : (
                <AreaTrend fitDomain data={series} xKey="date" yKey="value" color={t.color} height={280} format={yFormat} xFormat={(d) => shortDate(d, bucket)} labelFormat={(d) => longDate(d, bucket)} />
              )}
            </div>
          </Card>

          {t.kind === "fuel" && stats.data?.fuel !== null && stats.data?.fuel !== undefined ? (
            <Card>
              <CardHeader title="Fuel economy" description="Full-tank to full-tank method" />
              <div className="grid grid-cols-2 gap-3 p-5 sm:grid-cols-4 sm:p-6">
                {[
                  ["Efficiency", stats.data.fuel.efficiency === null ? "—" : `${formatNumber(stats.data.fuel.efficiency, 2)} ${t.config.distanceUnit ?? "km"}/${t.config.volumeUnit ?? "L"}`],
                  ["Cost / " + (t.config.distanceUnit ?? "km"), stats.data.fuel.costPerDistance === null ? "—" : formatValue(stats.data.fuel.costPerDistance, "amount", { ...t.config, decimals: 3 })],
                  ["Distance", `${formatNumber(stats.data.fuel.distance, 0)} ${t.config.distanceUnit ?? "km"}`],
                  ["Fuel used", `${formatNumber(stats.data.fuel.totalVolume, 1)} ${t.config.volumeUnit ?? "L"}`],
                  ["Total spent", formatValue(stats.data.fuel.totalCost, "amount", t.config)],
                  ["Avg price", stats.data.fuel.avgUnitPrice === null ? "—" : `${formatValue(stats.data.fuel.avgUnitPrice, "amount", { ...t.config, decimals: 3 })}/${t.config.volumeUnit ?? "L"}`],
                ].map(([label, value]) => (
                  <div key={label} className="rounded-2xl bg-input p-3.5">
                    <div className="text-[11px] font-medium uppercase tracking-wider text-fg-subtle">{label}</div>
                    <div className="mt-1 truncate font-semibold tabular">{value}</div>
                  </div>
                ))}
              </div>
              {stats.data.fuel.efficiencySeries.length > 1 ? (
                <div className="px-2 pb-4 sm:px-4">
                  <AreaTrend fitDomain data={stats.data.fuel.efficiencySeries} xKey="date" yKey="value" color={t.color} height={200} format={(v) => formatNumber(v, 1)} xFormat={(d) => shortDate(d)} labelFormat={(d) => longDate(d)} />
                </div>
              ) : null}
            </Card>
          ) : null}

          <div className="grid gap-4 lg:grid-cols-2">
            {t.goal !== null && s !== undefined ? (
              <Card className="flex items-center gap-5 p-5 sm:p-6">
                <Ring progress={s.goalProgress ?? 0} color={t.goal.direction === "atMost" && (s.goalProgress ?? 0) > 1 ? "var(--danger)" : t.color} size={104} stroke={10}>
                  <div className="text-center">
                    <div className="text-xl font-semibold tabular">{Math.round((s.goalProgress ?? 0) * 100)}%</div>
                  </div>
                </Ring>
                <div className="min-w-0">
                  <div className="text-xs font-medium uppercase tracking-wider text-fg-subtle">{t.goal.period}ly goal</div>
                  <div className="mt-1 text-lg font-semibold tracking-tight">
                    {t.goal.direction === "atLeast" ? "At least" : "At most"} {format(t.goal.target)}
                  </div>
                  <div className="mt-1 text-sm text-fg-muted">
                    {format(t.goal.period === "day" ? s.today : s[t.goal.period])} so far
                  </div>
                </div>
              </Card>
            ) : null}
            <Card className={t.goal === null ? "lg:col-span-2" : ""}>
              <CardHeader title="By weekday" />
              <div className="px-2 pb-3 pt-2 sm:px-4">
                {stats.data === undefined ? <Skeleton className="mx-3 h-40" /> : <Bars data={stats.data.byWeekday.map((w) => ({ day: WEEKDAYS[w.weekday - 1] ?? "", value: w.value }))} xKey="day" yKey="value" color={t.color} height={160} format={yFormat} highlightLast={false} />}
              </div>
            </Card>
          </div>

          <Card>
            <CardHeader title="Last 12 months" description="Daily activity" />
            <div className="px-5 pb-5 pt-4 sm:px-6">{stats.data === undefined ? <Skeleton className="h-28" /> : <Heatmap data={stats.data.heatmap} color={t.color} format={(c) => `${longDate(c.date)} — ${c.count === 0 ? "no entries" : format(c.value)}`} />}</div>
          </Card>

          {t.kind !== "event" ? (
            <Card>
              <CardHeader title="Time of day" />
              <div className="px-2 pb-3 pt-2 sm:px-4">
                {stats.data === undefined ? <Skeleton className="mx-3 h-40" /> : <Bars data={stats.data.byHour.map((h) => ({ hour: `${h.hour}:00`, value: h.value }))} xKey="hour" yKey="value" color={t.color} height={160} format={yFormat} highlightLast={false} />}
              </div>
            </Card>
          ) : null}
        </div>

        <Card className="flex h-fit flex-col xl:sticky xl:top-6">
          <CardHeader title="Entries" description={entries.data === undefined ? undefined : `${entries.data.total.toLocaleString()} total`} action={<Button size="sm" variant="soft" onClick={() => openEntry(t)}><Plus /> Add</Button>} />
          <div className="px-5 pt-3 sm:px-6">
            <div className="relative">
              <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-fg-subtle" />
              <input
                value={q}
                onChange={(e) => {
                  setQ(e.target.value);
                  setPage(1);
                }}
                placeholder="Search notes and tags"
                aria-label="Search entries"
                className="h-10 w-full rounded-xl border border-line bg-input pl-9 pr-3 text-sm outline-none transition focus:border-brand focus:ring-4 focus:ring-brand/15"
              />
            </div>
          </div>
          <div className="px-2 py-2 xl:max-h-[calc(100dvh-16rem)] xl:overflow-y-auto">
            {entries.data === undefined ? (
              <div className="space-y-2 p-3">
                {Array.from({ length: 6 }, (_, i) => (
                  <Skeleton key={i} className="h-14" />
                ))}
              </div>
            ) : entries.data.items.length === 0 ? (
              <p className="px-4 py-12 text-center text-sm text-fg-muted">{q === "" ? "No entries yet — log your first one." : "No entries match."}</p>
            ) : (
              entries.data.items.map((e) => <EntryRow key={e.id} entry={e} tracker={t} fields={fields} onEdit={() => openEntry(t, e)} />)
            )}
          </div>
          {totalPages > 1 ? (
            <div className="flex items-center justify-between border-t border-line px-5 py-3">
              <Button size="sm" variant="ghost" disabled={page <= 1} onClick={() => setPage((p) => p - 1)}>
                <ChevronLeft /> Prev
              </Button>
              <span className="text-xs text-fg-subtle tabular">
                {page} / {totalPages}
              </span>
              <Button size="sm" variant="ghost" disabled={page >= totalPages} onClick={() => setPage((p) => p + 1)}>
                Next <ChevronRight />
              </Button>
            </div>
          ) : null}
        </Card>
      </div>
    </>
  );
}
