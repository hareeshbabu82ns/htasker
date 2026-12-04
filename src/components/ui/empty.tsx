import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

export function EmptyState({ icon, title, description, action, className }: { icon: ReactNode; title: string; description: string; action?: ReactNode; className?: string }) {
  return (
    <div className={cn("flex flex-col items-center justify-center rounded-3xl border border-dashed border-line-strong px-6 py-14 text-center", className)}>
      <div className="relative mb-5">
        <div className="absolute inset-0 rounded-2xl bg-brand/30 blur-xl" />
        <div className="brand-gradient relative grid size-14 place-items-center rounded-2xl text-white shadow-glow [&_svg]:size-6">{icon}</div>
      </div>
      <h3 className="text-base font-semibold tracking-tight">{title}</h3>
      <p className="mt-1 max-w-sm text-sm text-fg-muted">{description}</p>
      {action !== undefined ? <div className="mt-6">{action}</div> : null}
    </div>
  );
}
