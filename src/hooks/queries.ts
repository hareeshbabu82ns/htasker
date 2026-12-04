"use client";
import { keepPreviousData, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { api } from "@/lib/api-client";
import type { ApiKeyDTO, AppSettingsDTO, EntryDTO, GroupDTO, OverviewStats, Paged, TrackerDTO, TrackerStats } from "@/lib/types";
import type { z } from "zod";
import type { entryInputSchema, groupInputSchema, trackerInputSchema } from "@/lib/schemas";
import { errorMessage } from "@/lib/utils";

export type TrackerInput = z.input<typeof trackerInputSchema>;
export type GroupInput = z.input<typeof groupInputSchema>;
export type EntryInput = Omit<z.input<typeof entryInputSchema>, "timestamp" | "endedAt"> & { timestamp?: string; endedAt?: string | null };

export const qk = {
  trackers: (archived = false) => ["trackers", { archived }] as const,
  tracker: (id: string) => ["tracker", id] as const,
  stats: (id: string, range: string) => ["tracker", id, "stats", range] as const,
  entries: (id: string, page: number, q: string) => ["tracker", id, "entries", page, q] as const,
  recent: ["entries", "recent"] as const,
  groups: ["groups"] as const,
  overview: ["overview"] as const,
  apiKeys: ["api-keys"] as const,
  settings: ["admin", "settings"] as const,
};

const onError = (e: unknown) => toast.error(errorMessage(e));

export function useTrackers(archived = false) {
  return useQuery({ queryKey: qk.trackers(archived), queryFn: () => api.get<TrackerDTO[]>(`/trackers${archived ? "?archived=1" : ""}`) });
}

export function useTracker(id: string) {
  return useQuery({ queryKey: qk.tracker(id), queryFn: () => api.get<TrackerDTO>(`/trackers/${id}`) });
}

export function useTrackerStats(id: string, range: string) {
  return useQuery({ queryKey: qk.stats(id, range), queryFn: () => api.get<TrackerStats>(`/trackers/${id}/stats?range=${range}`), placeholderData: keepPreviousData });
}

export function useEntries(trackerId: string, page: number, q: string) {
  return useQuery({
    queryKey: qk.entries(trackerId, page, q),
    queryFn: () => api.get<Paged<EntryDTO>>(`/trackers/${trackerId}/entries?page=${page}&limit=20${q === "" ? "" : `&q=${encodeURIComponent(q)}`}`),
    placeholderData: keepPreviousData,
  });
}

export function useRecentEntries() {
  return useQuery({ queryKey: qk.recent, queryFn: () => api.get<Paged<EntryDTO>>(`/entries?limit=12`) });
}

export function useGroups() {
  return useQuery({ queryKey: qk.groups, queryFn: () => api.get<GroupDTO[]>("/groups") });
}

export function useOverview() {
  return useQuery({ queryKey: qk.overview, queryFn: () => api.get<OverviewStats>("/stats/overview") });
}

/** Invalidate everything derived from entries. */
function useRefreshAll() {
  const qc = useQueryClient();
  return () =>
    Promise.all([
      qc.invalidateQueries({ queryKey: ["trackers"] }),
      qc.invalidateQueries({ queryKey: ["tracker"] }),
      qc.invalidateQueries({ queryKey: ["entries"] }),
      qc.invalidateQueries({ queryKey: qk.overview }),
      qc.invalidateQueries({ queryKey: qk.groups }),
    ]);
}

export function useSaveTracker() {
  const refresh = useRefreshAll();
  return useMutation({
    mutationFn: ({ id, data }: { id?: string; data: Partial<TrackerInput> }) =>
      id === undefined ? api.post<TrackerDTO>("/trackers", data) : api.patch<TrackerDTO>(`/trackers/${id}`, data),
    onSuccess: refresh,
    onError,
  });
}

export function useDeleteTracker() {
  const refresh = useRefreshAll();
  return useMutation({ mutationFn: (id: string) => api.del(`/trackers/${id}`), onSuccess: refresh, onError });
}

export function useSaveGroup() {
  const refresh = useRefreshAll();
  return useMutation({
    mutationFn: ({ id, data }: { id?: string; data: Partial<GroupInput> }) =>
      id === undefined ? api.post<GroupDTO>("/groups", data) : api.patch<GroupDTO>(`/groups/${id}`, data),
    onSuccess: refresh,
    onError,
  });
}

export function useDeleteGroup() {
  const refresh = useRefreshAll();
  return useMutation({ mutationFn: ({ id, withTrackers }: { id: string; withTrackers: boolean }) => api.del(`/groups/${id}${withTrackers ? "?trackers=delete" : ""}`), onSuccess: refresh, onError });
}

export function useSaveEntry(trackerId: string) {
  const refresh = useRefreshAll();
  return useMutation({
    mutationFn: ({ id, data }: { id?: string; data: Partial<EntryInput> }) =>
      id === undefined ? api.post<EntryDTO>(`/trackers/${trackerId}/entries`, data) : api.patch<EntryDTO>(`/trackers/${trackerId}/entries/${id}`, data),
    onSuccess: refresh,
    onError,
  });
}

export function useDeleteEntry() {
  const refresh = useRefreshAll();
  return useMutation({ mutationFn: (id: string) => api.del(`/entries/${id}`), onSuccess: refresh, onError });
}

export function useTimer(trackerId: string) {
  const refresh = useRefreshAll();
  return useMutation({
    mutationFn: (action: "start" | "stop") => api.post<EntryDTO>(`/trackers/${trackerId}/timer`, { action }),
    onSuccess: refresh,
    onError,
  });
}

export function useApiKeys() {
  return useQuery({ queryKey: qk.apiKeys, queryFn: () => api.get<ApiKeyDTO[]>("/api-keys") });
}

export function useAppSettings(enabled: boolean) {
  return useQuery({ queryKey: qk.settings, queryFn: () => api.get<AppSettingsDTO>("/admin/settings"), enabled });
}

export { useRefreshAll };
