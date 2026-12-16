export type Variant = "primary" | "ink" | "ghost" | "danger";

export function buttonClass(variant: Variant = "primary", extra = "") {
  const base =
    "inline-flex items-center justify-center gap-2 h-11 px-5 text-[14px] font-semibold tracking-[-0.005em] transition-[background,color,transform,border-color] duration-200 active:translate-y-px disabled:cursor-not-allowed disabled:opacity-60 select-none";
  const v = {
    primary: "bg-signal text-white hover:bg-signal-deep",
    ink: "bg-ink text-paper hover:bg-ink-2",
    ghost: "border border-ink text-ink hover:bg-ink hover:text-paper",
    danger: "border border-signal text-signal hover:bg-signal hover:text-white",
  }[variant];
  return `${base} ${v} ${extra}`;
}
