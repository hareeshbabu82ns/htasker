"use client";
import { Switch as S } from "radix-ui";
import { cn } from "@/lib/utils";

interface SwitchProps {
  checked: boolean;
  onCheckedChange: (v: boolean) => void;
  id?: string;
  disabled?: boolean;
  label?: string;
}

export function Switch({ checked, onCheckedChange, id, disabled, label }: SwitchProps) {
  return (
    <S.Root
      id={id}
      checked={checked}
      onCheckedChange={onCheckedChange}
      disabled={disabled}
      aria-label={label}
      className={cn(
        "relative inline-flex h-7 w-12 shrink-0 cursor-pointer items-center rounded-full border border-line transition-colors duration-300 disabled:opacity-50",
        checked ? "brand-gradient" : "bg-input",
      )}
    >
      <S.Thumb className="block size-5 translate-x-1 rounded-full bg-white shadow-md transition-transform duration-300 ease-[var(--ease-spring)] data-[state=checked]:translate-x-6" />
    </S.Root>
  );
}
