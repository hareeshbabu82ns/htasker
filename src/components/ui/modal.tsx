"use client";
import { Dialog } from "radix-ui";
import { Drawer } from "vaul";
import { X } from "lucide-react";
import type { ReactNode } from "react";
import { useIsDesktop } from "@/hooks/use-media";
import { cn } from "@/lib/utils";

interface ModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: string;
  description?: string;
  children: ReactNode;
  footer?: ReactNode;
  size?: "sm" | "md" | "lg";
}

/** Bottom sheet on phones, centered dialog on tablets and desktop. */
export function Modal({ open, onOpenChange, title, description, children, footer, size = "md" }: ModalProps) {
  const desktop = useIsDesktop();
  if (!desktop) {
    return (
      <Drawer.Root open={open} onOpenChange={onOpenChange} repositionInputs={false}>
        <Drawer.Portal>
          <Drawer.Overlay className="fixed inset-0 z-50 bg-black/50 backdrop-blur-[2px]" />
          <Drawer.Content className="fixed inset-x-0 bottom-0 z-50 flex max-h-[94dvh] flex-col rounded-t-[28px] border-t border-line bg-bg-elevated shadow-pop outline-none">
            <div className="mx-auto mt-3 h-1.5 w-10 shrink-0 rounded-full bg-line-strong" />
            <div className="px-5 pb-2 pt-4">
              <Drawer.Title className="text-lg font-semibold tracking-tight">{title}</Drawer.Title>
              {description !== undefined ? <Drawer.Description className="mt-0.5 text-sm text-fg-muted">{description}</Drawer.Description> : <Drawer.Description className="sr-only">{title}</Drawer.Description>}
            </div>
            <div className="flex-1 overflow-y-auto px-5 pb-4 pt-2">{children}</div>
            {footer !== undefined ? <div className="pb-safe flex gap-2 border-t border-line px-5 py-3 [&>*]:flex-1">{footer}</div> : <div className="pb-safe" />}
          </Drawer.Content>
        </Drawer.Portal>
      </Drawer.Root>
    );
  }
  return (
    <Dialog.Root open={open} onOpenChange={onOpenChange}>
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-50 bg-black/45 backdrop-blur-[3px] data-[state=closed]:animate-out data-[state=open]:animate-[fade-in_0.2s_ease]" />
        <Dialog.Content
          className={cn(
            "fixed left-1/2 top-1/2 z-50 flex max-h-[88dvh] w-[calc(100vw-2rem)] -translate-x-1/2 -translate-y-1/2 flex-col rounded-3xl border border-line bg-bg-elevated shadow-pop outline-none data-[state=open]:animate-[modal-in_0.28s_var(--ease-spring)]",
            size === "sm" ? "max-w-md" : size === "md" ? "max-w-xl" : "max-w-3xl",
          )}
        >
          <div className="flex items-start justify-between gap-4 px-6 pb-2 pt-6">
            <div>
              <Dialog.Title className="text-lg font-semibold tracking-tight">{title}</Dialog.Title>
              {description !== undefined ? <Dialog.Description className="mt-0.5 text-sm text-fg-muted">{description}</Dialog.Description> : <Dialog.Description className="sr-only">{title}</Dialog.Description>}
            </div>
            <Dialog.Close className="-mr-2 -mt-1 rounded-lg p-2 text-fg-subtle transition hover:bg-input hover:text-fg" aria-label="Close">
              <X className="size-4" />
            </Dialog.Close>
          </div>
          <div className="flex-1 overflow-y-auto px-6 pb-6 pt-2">{children}</div>
          {footer !== undefined ? <div className="flex justify-end gap-2 border-t border-line px-6 py-4">{footer}</div> : null}
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
