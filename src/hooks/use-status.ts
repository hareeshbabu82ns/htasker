"use client";
import { useQuery } from "@tanstack/react-query";
import { api } from "@/lib/api-client";

export interface PublicStatus {
  appName: string;
  registrationMode: "closed" | "open" | "restricted";
  needsSetup: boolean;
  registrationOpen: boolean;
}

export function usePublicStatus() {
  return useQuery({ queryKey: ["public-status"], queryFn: () => api.get<PublicStatus>("/public/status"), staleTime: 60_000 });
}
