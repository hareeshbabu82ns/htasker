"use client";
import { Check } from "lucide-react";
import { COLORS, ICON_NAMES, Icon } from "@/components/ui/icon";
import { cn } from "@/lib/utils";

export function ColorPicker({ value, onChange }: { value: string; onChange: (c: string) => void }) {
  return (
    <div className="flex flex-wrap gap-2" role="radiogroup" aria-label="Color">
      {COLORS.map((c) => (
        <button
          key={c}
          type="button"
          role="radio"
          aria-checked={value === c}
          aria-label={c}
          onClick={() => onChange(c)}
          className={cn("grid size-9 place-items-center rounded-full transition-transform duration-200 hover:scale-110", value === c && "scale-110 ring-2 ring-offset-2 ring-offset-bg-elevated")}
          style={{ background: c, ["--tw-ring-color" as string]: c }}
        >
          {value === c ? <Check className="size-4 text-white" strokeWidth={3} /> : null}
        </button>
      ))}
    </div>
  );
}

export function IconPicker({ value, onChange, color }: { value: string; onChange: (i: string) => void; color: string }) {
  return (
    <div className="grid max-h-44 grid-cols-8 gap-1.5 overflow-y-auto rounded-2xl border border-line bg-input p-2 sm:grid-cols-10" role="radiogroup" aria-label="Icon">
      {ICON_NAMES.map((name) => {
        const active = name === value;
        return (
          <button
            key={name}
            type="button"
            role="radio"
            aria-checked={active}
            aria-label={name}
            onClick={() => onChange(name)}
            className={cn("grid aspect-square place-items-center rounded-xl transition-all duration-200", active ? "text-white shadow-md" : "text-fg-muted hover:bg-card-hover hover:text-fg")}
            style={active ? { background: color } : undefined}
          >
            <Icon name={name} className="size-[18px]" />
          </button>
        );
      })}
    </div>
  );
}
