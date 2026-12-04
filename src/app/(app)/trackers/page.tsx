"use client";
import { Archive, Layers, Plus, Search } from "lucide-react";
import { useMemo, useState } from "react";
import { PageHeader } from "@/components/app/shell";
import { useShell } from "@/components/app/shell-context";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty";
import { IconChip } from "@/components/ui/icon";
import { TrackerCard } from "@/components/trackers/tracker-card";
import { useGroups, useTrackers } from "@/hooks/queries";
import { KINDS } from "@/lib/kinds";
import { TRACKER_KINDS, type TrackerDTO } from "@/lib/types";
import { cn } from "@/lib/utils";

function Chip({ active, onClick, children }: { active: boolean; onClick: () => void; children: React.ReactNode }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={active}
      className={cn(
        "flex h-9 shrink-0 items-center gap-1.5 rounded-full border px-3.5 text-sm font-medium transition-all duration-200",
        active ? "border-transparent bg-fg text-bg" : "border-line text-fg-muted hover:border-line-strong hover:text-fg",
      )}
    >
      {children}
    </button>
  );
}

export default function TrackersPage() {
  const { openTrackerForm } = useShell();
  const [archived, setArchived] = useState(false);
  const trackers = useTrackers(archived);
  const groups = useGroups();
  const [q, setQ] = useState("");
  const [group, setGroup] = useState<string>("all");
  const [kind, setKind] = useState<string>("all");

  const filtered = useMemo(() => {
    const needle = q.trim().toLowerCase();
    return (trackers.data ?? []).filter(
      (t) =>
        (needle === "" || t.name.toLowerCase().includes(needle) || t.description.toLowerCase().includes(needle)) &&
        (group === "all" || (group === "none" ? t.groupId === null : t.groupId === group)) &&
        (kind === "all" || t.kind === kind),
    );
  }, [trackers.data, q, group, kind]);

  const sections = useMemo(() => {
    if (group !== "all") return [{ id: group, name: null as string | null, color: "", icon: "", items: filtered }];
    const out: { id: string; name: string | null; color: string; icon: string; items: TrackerDTO[] }[] = [];
    for (const g of groups.data ?? []) {
      const items = filtered.filter((t) => t.groupId === g.id);
      if (items.length > 0) out.push({ id: g.id, name: g.name, color: g.color, icon: g.icon, items });
    }
    const rest = filtered.filter((t) => t.groupId === null || !(groups.data ?? []).some((g) => g.id === t.groupId));
    if (rest.length > 0) out.push({ id: "none", name: out.length > 0 ? "Ungrouped" : null, color: "", icon: "", items: rest });
    return out;
  }, [filtered, groups.data, group]);

  const kindsPresent = useMemo(() => TRACKER_KINDS.filter((k) => (trackers.data ?? []).some((t) => t.kind === k)), [trackers.data]);
  const groupName = new Map((groups.data ?? []).map((g) => [g.id, g.name]));

  return (
    <>
      <PageHeader
        title={archived ? "Archived trackers" : "Trackers"}
        description={trackers.data === undefined ? " " : `${trackers.data.length} ${archived ? "archived" : "active"} tracker${trackers.data.length === 1 ? "" : "s"}`}
        actions={
          <>
            <Button variant={archived ? "soft" : "secondary"} onClick={() => setArchived((a) => !a)}>
              <Archive /> {archived ? "Show active" : "Archived"}
            </Button>
            <Button onClick={() => openTrackerForm(undefined, group !== "all" && group !== "none" ? group : null)}>
              <Plus /> New tracker
            </Button>
          </>
        }
      />

      <div className="mb-6 space-y-3">
        <div className="relative max-w-xl">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-fg-subtle" />
          <input
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Search trackers"
            aria-label="Search trackers"
            className="h-11 w-full rounded-2xl border border-line bg-input pl-10 pr-4 text-[15px] outline-none transition focus:border-brand focus:ring-4 focus:ring-brand/15"
          />
        </div>
        <div className="no-scrollbar -mx-4 flex gap-2 overflow-x-auto px-4 sm:mx-0 sm:flex-wrap sm:px-0">
          <Chip active={group === "all"} onClick={() => setGroup("all")}>
            All groups
          </Chip>
          {(groups.data ?? []).map((g) => (
            <Chip key={g.id} active={group === g.id} onClick={() => setGroup(g.id)}>
              <span className="size-2 rounded-full" style={{ background: g.color }} /> {g.name}
            </Chip>
          ))}
          <Chip active={group === "none"} onClick={() => setGroup("none")}>
            Ungrouped
          </Chip>
          {kindsPresent.length > 1 ? <span className="mx-1 w-px shrink-0 self-stretch bg-line" /> : null}
          {kindsPresent.length > 1
            ? kindsPresent.map((k) => (
                <Chip key={k} active={kind === k} onClick={() => setKind(kind === k ? "all" : k)}>
                  {KINDS[k].label}
                </Chip>
              ))
            : null}
        </div>
      </div>

      {trackers.isLoading ? (
        <div className="grid gap-3 sm:grid-cols-2 lg:gap-4 xl:grid-cols-3 2xl:grid-cols-4">
          {Array.from({ length: 8 }, (_, i) => (
            <Skeleton key={i} className="h-48 rounded-3xl" />
          ))}
        </div>
      ) : filtered.length === 0 ? (
        <EmptyState
          icon={<Layers />}
          title={trackers.data?.length === 0 ? (archived ? "No archived trackers" : "No trackers yet") : "No matches"}
          description={trackers.data?.length === 0 ? "Create a tracker for anything you want to measure." : "Try a different search or filter."}
          action={
            archived ? undefined : (
              <Button onClick={() => openTrackerForm()}>
                <Plus /> New tracker
              </Button>
            )
          }
        />
      ) : (
        <div className="space-y-10">
          {sections.map((s) => (
            <section key={s.id}>
              {s.name !== null ? (
                <div className="mb-4 flex items-center gap-2.5">
                  {s.icon !== "" ? <IconChip icon={s.icon} color={s.color} size="sm" /> : null}
                  <h2 className="text-lg font-semibold tracking-tight">{s.name}</h2>
                  <span className="text-sm text-fg-subtle">{s.items.length}</span>
                </div>
              ) : null}
              <div className="grid gap-3 sm:grid-cols-2 lg:gap-4 xl:grid-cols-3 2xl:grid-cols-4 min-[1900px]:grid-cols-5">
                {s.items.map((t, i) => (
                  <TrackerCard key={t.id} tracker={t} index={i} groupName={t.groupId === null ? undefined : groupName.get(t.groupId)} />
                ))}
              </div>
            </section>
          ))}
        </div>
      )}
    </>
  );
}
