import { cva, type VariantProps } from "class-variance-authority";
import { Slot } from "radix-ui";
import type { ComponentProps } from "react";
import { cn } from "@/lib/utils";
import { Spinner } from "./spinner";

export const buttonVariants = cva(
  "relative inline-flex select-none items-center justify-center gap-2 whitespace-nowrap font-medium transition-[transform,background,box-shadow,color,opacity] duration-200 ease-[var(--ease-spring)] active:scale-[0.97] disabled:pointer-events-none disabled:opacity-50 [&_svg]:size-[1.1em] [&_svg]:shrink-0",
  {
    variants: {
      variant: {
        primary:
          "brand-gradient text-brand-fg shadow-glow hover:brightness-110 before:absolute before:inset-0 before:rounded-[inherit] before:shadow-[inset_0_1px_0_rgb(255_255_255/0.25)]",
        secondary: "surface text-fg hover:bg-card-hover",
        ghost: "text-fg-muted hover:bg-input hover:text-fg",
        outline: "border border-line-strong text-fg hover:bg-input",
        danger: "bg-danger text-white hover:brightness-110",
        soft: "bg-brand-soft text-brand hover:brightness-110",
      },
      size: {
        sm: "h-9 rounded-xl px-3 text-sm",
        md: "h-11 rounded-xl px-4 text-sm",
        lg: "h-12 rounded-2xl px-6 text-base",
        icon: "size-11 rounded-xl",
        "icon-sm": "size-9 rounded-lg",
      },
    },
    defaultVariants: { variant: "primary", size: "md" },
  },
);

interface ButtonProps extends ComponentProps<"button">, VariantProps<typeof buttonVariants> {
  asChild?: boolean;
  loading?: boolean;
}

export function Button({ className, variant, size, asChild = false, loading = false, children, disabled, ...props }: ButtonProps) {
  const Comp = asChild ? Slot.Root : "button";
  return (
    <Comp className={cn(buttonVariants({ variant, size }), className)} disabled={disabled === true || loading} {...props}>
      {loading ? <Spinner className="size-4" /> : null}
      {asChild ? children : <span className="contents">{children}</span>}
    </Comp>
  );
}
