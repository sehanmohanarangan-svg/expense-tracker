import * as React from "react";
import * as DialogPrimitive from "@radix-ui/react-dialog";
import * as ToastPrimitive from "@radix-ui/react-toast";
import * as LabelPrimitive from "@radix-ui/react-label";
import { Slot } from "@radix-ui/react-slot";
import { cva } from "class-variance-authority";
import { X } from "lucide-react";
import { cn } from "../lib/utils.jsx";
import { useToast } from "../hooks/useToast.jsx";

// Button
const btnVariants = cva("inline-flex items-center justify-center rounded text-sm font-medium transition-colors focus:outline-none focus:ring-2 focus:ring-slate-900 focus:ring-offset-1 disabled:opacity-50 disabled:pointer-events-none", {
  variants: {
    variant: {
      default: "bg-slate-900 text-white hover:bg-slate-800",
      outline: "border border-slate-300 bg-white text-slate-900 hover:bg-slate-50",
      ghost: "text-slate-700 hover:bg-slate-100",
      destructive: "bg-red-600 text-white hover:bg-red-700",
    },
    size: { default: "h-9 px-4 py-2", sm: "h-7 px-3 text-xs", lg: "h-11 px-6 text-base", icon: "h-9 w-9" },
  },
  defaultVariants: { variant: "default", size: "default" },
});
export function Button({ className, variant, size, asChild, ...props }) {
  const Comp = asChild ? Slot : "button";
  return <Comp className={cn(btnVariants({ variant, size }), className)} {...props} />;
}

// Input
export function Input({ className, ...props }) {
  return <input className={cn("flex h-9 w-full rounded border border-slate-300 bg-white px-3 py-1 text-sm shadow-sm placeholder:text-slate-400 focus:outline-none focus:ring-1 focus:ring-slate-900 disabled:opacity-50", className)} {...props} />;
}

// Label
export function Label({ className, ...props }) {
  return <LabelPrimitive.Root className={cn("text-sm font-medium text-slate-700", className)} {...props} />;
}

// Skeleton
export function Skeleton({ className, ...props }) {
  return <div className={cn("animate-pulse rounded bg-slate-200", className)} {...props} />;
}

// Badge
export function Badge({ className, ...props }) {
  return <span className={cn("inline-flex items-center px-2 py-0.5 rounded text-xs font-medium border", className)} {...props} />;
}

// Dialog
export const Dialog = DialogPrimitive.Root;
export const DialogTrigger = DialogPrimitive.Trigger;
export function DialogContent({ className, children, ...props }) {
  return (
    <DialogPrimitive.Portal>
      <DialogPrimitive.Overlay className="fixed inset-0 z-50 bg-black/40 data-[state=open]:animate-in data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=open]:fade-in-0" />
      <DialogPrimitive.Content className={cn("fixed left-1/2 top-1/2 z-50 w-full max-w-md -translate-x-1/2 -translate-y-1/2 rounded-lg bg-white p-6 shadow-xl", className)} {...props}>
        {children}
        <DialogPrimitive.Close className="absolute right-4 top-4 rounded p-1 text-slate-400 hover:text-slate-700">
          <X className="h-4 w-4" />
        </DialogPrimitive.Close>
      </DialogPrimitive.Content>
    </DialogPrimitive.Portal>
  );
}
export function DialogHeader({ className, ...props }) { return <div className={cn("mb-4", className)} {...props} />; }
export function DialogTitle({ className, ...props }) { return <DialogPrimitive.Title className={cn("text-lg font-semibold text-slate-900", className)} {...props} />; }
export function DialogFooter({ className, ...props }) { return <div className={cn("flex justify-end gap-2 mt-4", className)} {...props} />; }

// Toast / Toaster
export function Toaster() {
  const { toasts, dismiss } = useToast();
  return (
    <ToastPrimitive.Provider>
      {toasts.map((t) => (
        <ToastPrimitive.Root
          key={t.id}
          open
          onOpenChange={(open) => { if (!open) dismiss(t.id); }}
          className={cn("fixed bottom-4 right-4 z-[100] flex items-start gap-3 rounded-lg border px-4 py-3 shadow-lg w-80 bg-white", t.variant === "destructive" && "border-red-200 bg-red-50")}
        >
          <div className="flex-1">
            {t.title && <ToastPrimitive.Title className="text-sm font-semibold text-slate-900">{t.title}</ToastPrimitive.Title>}
            {t.description && <ToastPrimitive.Description className="text-xs text-slate-500 mt-0.5">{t.description}</ToastPrimitive.Description>}
          </div>
          <ToastPrimitive.Close className="text-slate-400 hover:text-slate-700" onClick={() => dismiss(t.id)}>
            <X className="h-4 w-4" />
          </ToastPrimitive.Close>
        </ToastPrimitive.Root>
      ))}
      <ToastPrimitive.Viewport />
    </ToastPrimitive.Provider>
  );
}
