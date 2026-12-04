"use client";
import { createContext, useCallback, useContext, useMemo, useState, type ReactNode } from "react";
import type { EntryDTO, TrackerDTO } from "@/lib/types";
import { EntryFormModal } from "@/components/trackers/entry-form";
import { TrackerFormModal } from "@/components/trackers/tracker-form";
import { QuickLog } from "./quick-log";

export interface AppUser {
  id: string;
  name: string;
  email: string;
  username: string | null;
  role: "admin" | "user";
  image: string | null;
  twoFactorEnabled: boolean;
}

interface ShellCtx {
  user: AppUser;
  openEntry: (tracker: TrackerDTO, entry?: EntryDTO) => void;
  openTrackerForm: (tracker?: TrackerDTO, groupId?: string | null) => void;
  openQuickLog: () => void;
}

const Ctx = createContext<ShellCtx | null>(null);

export function ShellProvider({ user, children }: { user: AppUser; children: ReactNode }) {
  const [entryState, setEntryState] = useState<{ tracker: TrackerDTO; entry: EntryDTO | null } | null>(null);
  const [entryOpen, setEntryOpen] = useState(false);
  const [trackerState, setTrackerState] = useState<{ tracker: TrackerDTO | null; groupId: string | null }>({ tracker: null, groupId: null });
  const [trackerOpen, setTrackerOpen] = useState(false);
  const [quickOpen, setQuickOpen] = useState(false);

  const openEntry = useCallback((tracker: TrackerDTO, entry?: EntryDTO) => {
    setEntryState({ tracker, entry: entry ?? null });
    setEntryOpen(true);
  }, []);
  const openTrackerForm = useCallback((tracker?: TrackerDTO, groupId?: string | null) => {
    setTrackerState({ tracker: tracker ?? null, groupId: groupId ?? null });
    setTrackerOpen(true);
  }, []);
  const openQuickLog = useCallback(() => setQuickOpen(true), []);

  const value = useMemo(() => ({ user, openEntry, openTrackerForm, openQuickLog }), [user, openEntry, openTrackerForm, openQuickLog]);
  return (
    <Ctx.Provider value={value}>
      {children}
      {entryState !== null ? <EntryFormModal tracker={entryState.tracker} entry={entryState.entry} open={entryOpen} onOpenChange={setEntryOpen} /> : null}
      <TrackerFormModal open={trackerOpen} onOpenChange={setTrackerOpen} tracker={trackerState.tracker} defaultGroupId={trackerState.groupId} />
      <QuickLog open={quickOpen} onOpenChange={setQuickOpen} />
    </Ctx.Provider>
  );
}

export function useShell(): ShellCtx {
  const ctx = useContext(Ctx);
  if (ctx === null) throw new Error("useShell must be used inside ShellProvider");
  return ctx;
}
