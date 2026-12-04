import { useId } from "react";
import { cn } from "@/lib/utils";

export function LogoMark({ className }: { className?: string }) {
  const id = useId().replace(/:/g, "");
  return (
    <svg viewBox="0 0 64 64" className={cn("size-9", className)} aria-hidden="true">
      <defs>
        <linearGradient id={`lg-bg-${id}`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#8b70ff" />
          <stop offset="1" stopColor="#4a2fd6" />
        </linearGradient>
        <linearGradient id={`lg-bar-${id}`} x1="0" y1="1" x2="0" y2="0">
          <stop offset="0" stopColor="#ffffff" stopOpacity="0.7" />
          <stop offset="1" stopColor="#ffffff" />
        </linearGradient>
        <linearGradient id={`lg-shine-${id}`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#ffffff" stopOpacity="0.35" />
          <stop offset="0.5" stopColor="#ffffff" stopOpacity="0" />
        </linearGradient>
      </defs>
      <rect width="64" height="64" rx="16" fill={`url(#lg-bg-${id})`} />
      <rect width="64" height="64" rx="16" fill={`url(#lg-shine-${id})`} />
      <rect x="14" y="34" width="8" height="16" rx="4" fill={`url(#lg-bar-${id})`} />
      <rect x="28" y="24" width="8" height="26" rx="4" fill={`url(#lg-bar-${id})`} />
      <rect x="42" y="30" width="8" height="20" rx="4" fill={`url(#lg-bar-${id})`} />
      <circle cx="46" cy="17" r="5" fill="#38d3f2" />
    </svg>
  );
}

export function Logo({ className, name = "HTracker" }: { className?: string; name?: string }) {
  return (
    <span className={cn("flex items-center gap-2.5", className)}>
      <LogoMark />
      <span className="text-[17px] font-semibold tracking-tight">{name}</span>
    </span>
  );
}
