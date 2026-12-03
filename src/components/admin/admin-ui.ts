import { cn } from "@/lib/utils";

export const primaryButton = cn(
  "group bg-foreground text-background relative inline-flex h-11 items-center justify-center gap-2 overflow-hidden rounded-full px-5 text-sm font-medium",
  "focus-visible:ring-ember/40 transition-transform focus-visible:ring-4 focus-visible:outline-none active:scale-[0.98]",
  "disabled:pointer-events-none disabled:opacity-50"
);

export const secondaryButton = cn(
  "border-border bg-background/50 hover:bg-foreground hover:text-background inline-flex h-9 items-center justify-center gap-1.5 rounded-full border px-4 text-xs font-medium backdrop-blur",
  "focus-visible:ring-ember/40 transition-colors duration-300 focus-visible:ring-4 focus-visible:outline-none",
  "disabled:pointer-events-none disabled:opacity-40"
);

export const dangerButton = cn(
  secondaryButton,
  "text-destructive hover:bg-destructive hover:border-destructive hover:text-white"
);

export const inputClass =
  "bg-card/60 border-input h-14 w-full rounded-2xl border px-5 text-base outline-none transition-[border-color,box-shadow] duration-300 focus-visible:border-ember focus-visible:ring-ember/20 focus-visible:ring-4";

export const cardClass =
  "border-border bg-background/55 rounded-[1.75rem] border shadow-[0_30px_80px_-40px_rgb(0_0_0/0.35)] backdrop-blur-xl";
