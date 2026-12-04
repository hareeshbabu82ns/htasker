"use client";
import Link from "next/link";
import { motion } from "motion/react";
import { Activity, ArrowRight, CalendarCheck, Layers, Plus, Timer } from "lucide-react";
import { useMemo, type ReactNode } from "react";
import { PageHeader } from "@/components/app/shell";
import { useShell } from "@/components/app/shell-context";
import { Card, CardHeader, Skeleton } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty";
import { AnimatedNumber } from "@/components/ui/animated-number";
import { IconChip } from "@/components/ui/icon";
import { AreaTrend, longDate, shortDate } from "@/components/charts/charts";
import { Heatmap } from "@/components/charts/heatmap";
import { TrackerCard } from "@/components/trackers/tracker-card";
import { EntryRow } from "@/components/trackers/entry-row";
import { LiveElapsed } from "@/components/trackers/quick-action";
import { useGroups, useOverview, useRecentEntries, useTimer, useTrackers } from "@/hooks/queries";
import type { TrackerDTO } from "@/lib/types";

function greeting(): string {
  const h = new Date().getHours();
  return h < 5 ? "Good night" : h < 12 ? "Good morning" : h < 18 ? "Good afternoon" : "Good evening";
}

function StatTile({ label, value, icon, accent, index }: { label: string; value: number | undefined; icon: ReactNode; accent: string; index: number }) {
  return (
    <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: index * 0.05, duration: 0.45, ease: [0.22, 1, 0.36, 1] }}>
      <Card className="relative overflow-hidden p-4 sm:p-5">
        <div className="absolute -right-6 -top-6 size-24 rounded-full opacity-20 blur-2xl" style={{ background: accent }} />
        <div className="flex items-center justify-between">
          <span className="text-xs font-medium text-fg-muted">{label}</span>
          <span className="grid size-8 place-items-center rounded-xl [&_svg]:size-4" style={{ background: `${accent}22`, color: accent }}>
            {icon}
          </span>
        </div>
        <div className="mt-3 text-3xl font-semibold tracking-tight tabular">{value === undefined ? <Skeleton className="h-9 w-16" /> : <AnimatedNumber value={value} format={(n) => Math.round(n).toLocaleString()} />}</div>
      </Card>
    </motion.div>
  );
}

function RunningTimer({ tracker }: { tracker: TrackerDTO }) {
  const timer = useTimer(tracker.id);
  if (tracker.runningEntry === null) return null;
  return (
    <motion.div layout initial={{ opacity: 0, scale: 0.96 }} animate={{ opacity: 1, scale: 1 }} className="surface flex items-center gap-3 rounded-2xl p-3 pr-4">
      <IconChip icon={tracker.icon} color={tracker.color} size="md" />
      <Link href={`/trackers/${tracker.id}`} className="min-w-0 flex-1">
        <div className="truncate text-sm font-medium">{tracker.name}</div>
        <div className="flex items-center gap-1.5 text-xs text-danger">
          <span className="size-1.5 animate-pulse rounded-full bg-danger" /> Recording
        </div>
      </Link>
      <LiveElapsed since={tracker.runningEntry.timestamp} className="text-xl font-semibold tracking-tight" />
      <Button size="sm" variant="danger" loading={timer.isPending} onClick={() => timer.mutate("stop")}>
        Stop
      </Button>
    </motion.div>
  );
}

export default function DashboardPage() {
  const { user, openTrackerForm, openEntry } = useShell();
  const trackers = useTrackers();
  const overview = useOverview();
  const recent = useRecentEntries();
  const groups = useGroups();
  const byId = useMemo(() => new Map((trackers.data ?? []).map((t) => [t.id, t])), [trackers.data]);
  const groupName = useMemo(() => new Map((groups.data ?? []).map((g) => [g.id, g.name])), [groups.data]);
  const running = (trackers.data ?? []).filter((t) => t.runningEntry !== null);
  const featured = (trackers.data ?? []).slice(0, 8);
  const firstName = user.name.split(" ")[0] ?? user.name;
  const today = new Date().toLocaleDateString(undefined, { weekday: "long", month: "long", day: "numeric" });

  if (trackers.data !== undefined && trackers.data.length === 0) {
    return (
      <>
        <PageHeader eyebrow={today} title={`${greeting()}, ${firstName}`} description="Let's set up your first tracker." />
        <EmptyState
          icon={<Activity />}
          title="Track anything"
          description="Time, money, habits, measurements, moods, events or fuel — create a tracker and start logging in a tap."
          action={
            <Button size="lg" onClick={() => openTrackerForm()}>
              <Plus /> Create your first tracker
            </Button>
          }
        />
      </>
    );
  }

  return (
    <>
      <PageHeader
        eyebrow={today}
        title={`${greeting()}, ${firstName}`}
        description="Here's what's happening across your trackers."
        actions={
          <Button onClick={() => openTrackerForm()}>
            <Plus /> New tracker
          </Button>
        }
      />

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4 lg:gap-4">
        <StatTile index={0} label="Entries today" value={overview.data?.entriesToday} icon={<CalendarCheck />} accent="#8b70ff" />
        <StatTile index={1} label="This week" value={overview.data?.entriesWeek} icon={<Activity />} accent="#22c3a6" />
        <StatTile index={2} label="Active trackers" value={overview.data?.trackers} icon={<Layers />} accent="#38bdf8" />
        <StatTile index={3} label="Running timers" value={overview.data?.activeTimers} icon={<Timer />} accent="#f97316" />
      </div>

      {running.length > 0 ? (
        <div className="mt-4 grid gap-3 md:grid-cols-2 2xl:grid-cols-3">
          {running.map((t) => (
            <RunningTimer key={t.id} tracker={t} />
          ))}
        </div>
      ) : null}

      <section className="mt-8">
        <div className="mb-4 flex items-center justify-between">
          <h2 className="text-lg font-semibold tracking-tight">Your trackers</h2>
          <Link href="/trackers" className="flex items-center gap-1 text-sm text-fg-muted transition hover:text-fg">
            View all <ArrowRight className="size-4" />
          </Link>
        </div>
        <div className="grid gap-3 sm:grid-cols-2 lg:gap-4 xl:grid-cols-3 2xl:grid-cols-4">
          {trackers.isLoading
            ? Array.from({ length: 4 }, (_, i) => <Skeleton key={i} className="h-48 rounded-3xl" />)
            : featured.map((t, i) => <TrackerCard key={t.id} tracker={t} index={i} groupName={t.groupId === null ? undefined : groupName.get(t.groupId)} />)}
        </div>
      </section>

      <div className="mt-8 grid gap-4 xl:grid-cols-3">
        <Card className="xl:col-span-2">
          <CardHeader title="Activity" description="Entries logged over the last 30 days" />
          <div className="px-2 pb-4 pt-2 sm:px-4">
            {overview.data === undefined ? (
              <Skeleton className="mx-3 h-[240px]" />
            ) : (
              <AreaTrend data={overview.data.activity.map((a) => ({ date: a.date, value: a.value }))} xKey="date" yKey="value" color="#8b70ff" height={240} format={(v) => Math.round(v).toLocaleString()} xFormat={(d) => shortDate(d)} labelFormat={(d) => longDate(d)} />
            )}
          </div>
        </Card>
        <Card className="flex flex-col">
          <CardHeader title="Recent entries" action={<span className="text-xs text-fg-subtle">{overview.data?.entriesTotal.toLocaleString() ?? "—"} total</span>} />
          <div className="flex-1 px-2 pb-3 pt-2">
            {recent.data === undefined ? (
              <div className="space-y-2 px-3">
                {Array.from({ length: 5 }, (_, i) => (
                  <Skeleton key={i} className="h-12" />
                ))}
              </div>
            ) : recent.data.items.length === 0 ? (
              <p className="px-4 py-10 text-center text-sm text-fg-muted">Nothing logged yet.</p>
            ) : (
              recent.data.items.slice(0, 7).map((e) => {
                const t = byId.get(e.trackerId);
                return t === undefined ? null : <EntryRow key={e.id} entry={e} tracker={t} fields={[]} showTracker onEdit={() => openEntry(t, e)} />;
              })
            )}
          </div>
        </Card>
      </div>

      <Card className="mt-4">
        <CardHeader title="Your year" description="Every entry across all trackers" />
        <div className="px-5 pb-5 pt-4 sm:px-6">{overview.data === undefined ? <Skeleton className="h-28" /> : <Heatmap data={overview.data.heatmap} color="#8b70ff" />}</div>
      </Card>
    </>
  );
}
